// Booking lifecycle: hold a slot → Stripe deposit → confirm from the webhook.
import { availableSlots } from "./availability";
import { loadCatalog, priceCart, type Cart } from "./catalog";
import { siteUrl, stripeSecret } from "./config";
import { lockLocation, q, q1, qv, setting, tx } from "./db";
import { fail, logError } from "./http";
import { handleMembershipEvent } from "./membership";
import { bookingWithItems, metaCapi, sendBookingEmails } from "./notify";
import { bookingOpen, cleanText, digits, locationOrFail, randomId, trackingFrom, validEmail, type Location } from "./shop";
import { stripeCall } from "./stripe";
import { appointmentLabel, hhmm, minutesOf, money, nowUtc, shortLabel, utcIn, validDay } from "./time";

/** Validate the request, hold the slot, and return the Stripe Checkout URL. */
export async function startCheckout(req: Request, input: Record<string, any>) {
  if (!(await bookingOpen(input.preview))) fail(409, "Online booking is paused. Please call us to book.", { fallback: true });
  if (input.website) fail(400, "Invalid request."); // honeypot field, hidden from humans

  const loc = await locationOrFail(input.location);
  const cat = await loadCatalog();
  const cart = await priceCart(cat, String(input.vehicle_size ?? ""), String(input.package_id ?? ""), Array.isArray(input.extra_ids) ? input.extra_ids : [], input.upgraded_from ? String(input.upgraded_from) : null);

  const c = input.customer && typeof input.customer === "object" ? input.customer : {};
  const name = cleanText(c.name, 120);
  const email = cleanText(c.email, 190).toLowerCase();
  const phone = cleanText(c.phone, 40);
  const fieldErrors: Record<string, string> = {};
  if (Array.from(name).length < 2) fieldErrors.name = "Enter your name.";
  if (!validEmail(email)) fieldErrors.email = "Enter a valid email.";
  if (digits(phone).length < 10) fieldErrors.phone = "Enter a valid phone number.";
  if (Object.keys(fieldErrors).length) fail(422, "Please check your details.", { fields: fieldErrors });

  const day = String(input.date ?? "");
  const time = String(input.time ?? "");
  if (!validDay(day) || !/^\d{2}:\d{2}$/.test(time)) fail(400, "Choose a date and time.");
  const endMin = minutesOf(time) + cart.duration_min;

  const publicId = randomId();
  const holdMinutes = parseInt(await setting("hold_minutes", "35"), 10) || 35;
  const tracking = trackingFrom(req, input);

  const bookingId = await tx(async (db) => {
    await lockLocation(db, loc.id);
    if (!(await availableSlots(loc, day, cart.duration_min, db)).includes(time)) {
      fail(409, "That time was just taken. Please pick another slot.", { slot_taken: true });
    }
    const id = await qv<number>(
      `INSERT INTO bookings (public_id, location_id, status, starts_at, ends_at, vehicle_size, vehicle_info,
              customer_name, customer_email, customer_phone, notes, subtotal_cents, deposit_cents, balance_cents,
              hold_expires_at, flow_version, tracking_json, created_at)
         VALUES (?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'v2', ?, ?) RETURNING id`,
      [
        publicId, loc.id, `${day} ${time}`, `${day} ${hhmm(Math.min(endMin, 23 * 60 + 59))}`, cart.vehicle_size,
        cleanText(input.vehicle_info, 120) || null, name, email, phone, cleanText(input.notes, 1000) || null,
        cart.subtotal_cents, cart.deposit_cents, cart.balance_cents, utcIn(holdMinutes * 60), JSON.stringify(tracking), nowUtc(),
      ],
      db,
    );
    for (const l of cart.lines) {
      await q("INSERT INTO booking_items (booking_id, item_id, name, kind, price_cents, source) VALUES (?, ?, ?, ?, ?, ?)", [id, l.item_id, l.name, l.kind, l.price_cents, l.source], db);
    }
    return Number(id);
  });

  let session: { id: string; url: string };
  try {
    session = await createDepositSession(req, loc, publicId, cart, email, day, time);
  } catch (e) {
    await q("UPDATE bookings SET status = 'cancelled' WHERE id = ?", [bookingId]); // free the slot
    throw e;
  }
  await q("UPDATE bookings SET stripe_session_id = ? WHERE id = ?", [session.id, bookingId]);
  return { checkout_url: session.url, ref: publicId, cart };
}

function createDepositSession(req: Request, loc: Location, publicId: string, cart: Cart, email: string, day: string, time: string) {
  const site = siteUrl(req);
  const when = shortLabel(`${day} ${time}`);
  const names = cart.lines.map((l) => l.name).join(" + ");
  return stripeCall<{ id: string; url: string }>(stripeSecret(loc.id), "POST", "checkout/sessions", {
    mode: "payment",
    customer_email: email,
    client_reference_id: publicId,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: cart.deposit_cents,
        product_data: {
          name: `Booking deposit (${cart.deposit_percent}%) — Pineapple Autospa ${loc.name}`,
          description: Array.from(`${when} · ${names} · Balance ${money(cart.balance_cents)} due at appointment`).slice(0, 500).join(""),
        },
      },
    }],
    metadata: { booking_ref: publicId, location: loc.id },
    payment_intent_data: { description: `Deposit ${publicId} — ${when}`, metadata: { booking_ref: publicId, location: loc.id } },
    // Stripe's minimum is 30 minutes; our slot hold (hold_minutes) outlasts it.
    expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
    success_url: `${site}/book/success/?ref=${publicId}`,
    cancel_url: `${site}/book/?cancelled=${publicId}`,
  }, `checkout-${publicId}`);
}

/** Handle a verified Stripe event for `locationId`. Safe to call more than once per event. */
export async function handleStripeEvent(locationId: string, event: any): Promise<string> {
  const eventId = String(event?.id ?? "");
  if (!eventId) return "ignored";
  // Claim the event first (primary key), so concurrent retries can't both send emails.
  const claimed = await qv("INSERT INTO stripe_events (id, location_id, received_at) VALUES (?, ?, ?) ON CONFLICT (id) DO NOTHING RETURNING id", [eventId, locationId, nowUtc()]);
  if (!claimed) return "duplicate";

  const type = String(event.type ?? "");
  const obj = event.data?.object ?? {};
  const ref = obj.metadata?.booking_ref ?? obj.client_reference_id ?? null;
  try {
    const membership = await handleMembershipEvent(locationId, type, obj);
    if (membership !== null) return membership;
    if (ref && (type === "checkout.session.completed" || type === "checkout.session.async_payment_succeeded")) {
      return obj.payment_status === "paid" ? await confirmBooking(locationId, ref, obj) : "unpaid";
    }
    if (ref && type === "checkout.session.expired") {
      await q("UPDATE bookings SET status = 'expired' WHERE public_id = ? AND location_id = ? AND status = 'pending'", [ref, locationId]);
      return "expired";
    }
    return "ignored";
  } catch (e) {
    await q("DELETE FROM stripe_events WHERE id = ?", [eventId]); // let Stripe's retry process it again
    throw e;
  }
}

async function confirmBooking(locationId: string, ref: string, session: any): Promise<string> {
  const b = await q1("SELECT * FROM bookings WHERE public_id = ? AND location_id = ?", [ref, locationId]);
  if (!b) {
    logError(`Webhook: paid session for unknown booking ${ref} at ${locationId}`);
    return "unknown";
  }
  if (b.status === "confirmed") return "already-confirmed";
  if (Number(session.amount_total ?? -1) !== Number(b.deposit_cents)) logError(`Webhook: amount mismatch for ${ref}: paid ${session.amount_total} expected ${b.deposit_cents}`);
  if (b.status !== "pending") logError(`Webhook: booking ${ref} was ${b.status} when payment arrived; confirming anyway — check for a double-booked slot.`);

  await q("UPDATE bookings SET status = 'confirmed', paid_at = ?, stripe_payment_intent = ? WHERE id = ?", [nowUtc(), session.payment_intent ?? null, b.id]);
  try {
    await sendBookingEmails(Number(b.id));
  } catch (e) {
    logError(`Booking ${ref} emails failed: ${(e as Error).message}`);
  }
  const tracking = safeJson(b.tracking_json);
  const items = (await q("SELECT item_id FROM booking_items WHERE booking_id = ?", [b.id])).map((r) => r.item_id);
  await metaCapi("Purchase", `booking-${ref}`, {
    currency: "USD", value: round2(Number(b.subtotal_cents) / 100), deposit: round2(Number(b.deposit_cents) / 100),
    content_ids: items, content_type: "product", location: locationId,
  }, { ...tracking, email: b.customer_email, phone: b.customer_phone }, tracking.source_url ?? null);
  return "confirmed";
}

export const round2 = (n: number) => Math.round(n * 100) / 100;
export function safeJson(s: unknown): Record<string, any> {
  try {
    const v = JSON.parse(String(s ?? ""));
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

/** What the success page shows. The ref is a random 24-char id, so it is safe to look up by. */
export async function bookingSummary(ref: string) {
  const row = await q1("SELECT id FROM bookings WHERE public_id = ?", [ref]);
  if (!row) return null;
  const b = await bookingWithItems(Number(row.id));
  return {
    ref: b.public_id,
    status: b.status,
    location: { id: b.location_id, name: b.location_name, address: b.location_address },
    starts_at: b.starts_at,
    when: appointmentLabel(b.starts_at),
    first_name: String(b.customer_name).split(" ")[0],
    items: b.items.map((i: any) => ({ item_id: i.item_id, name: i.name, price_cents: Number(i.price_cents), source: i.source })),
    subtotal_cents: Number(b.subtotal_cents),
    deposit_cents: Number(b.deposit_cents),
    balance_cents: Number(b.balance_cents),
    balance_policy: await setting("balance_policy", ""),
  };
}

/** Customer came back from Stripe without paying: expire the session and free the slot now. */
export async function releaseBooking(ref: string): Promise<string> {
  const b = await q1("SELECT * FROM bookings WHERE public_id = ?", [ref]);
  if (!b || b.status !== "pending") return b?.status ?? "unknown";
  if (b.stripe_session_id) {
    try {
      await stripeCall(stripeSecret(b.location_id), "POST", `checkout/sessions/${b.stripe_session_id}/expire`);
    } catch (e) {
      // Already paid or already expired: let the webhook decide, don't free a paid slot.
      logError(`Release ${ref}: ${(e as Error).message}`);
      return "pending";
    }
  }
  await q("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'pending'", [b.id]);
  return "cancelled";
}
