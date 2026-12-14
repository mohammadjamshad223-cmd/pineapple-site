// Memberships: monthly Stripe subscriptions billed to the member's home location.
// Valid at both locations; staff check status in the admin panel by name, phone or plate.
import { mailConfig, siteUrl, stripeSecret } from "./config";
import { q, q1, qv } from "./db";
import { fail, logError } from "./http";
import { metaCapi, sendMail } from "./notify";
import { bookingOpen, cleanText, digits, locationOrFail, randomId, trackingFrom, validEmail } from "./shop";
import { stripeCall } from "./stripe";
import { money, nowUtc, utcFromTs } from "./time";

export const MEMBER_LIVE_STATUSES = ["active", "past_due"];

export function normalizePlate(plate: string): string {
  return plate.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
}

/** Plans for the site, with whether online signup is ready (Stripe prices exist for every location). */
export async function membershipPlansPublic() {
  const plans = (await q("SELECT id, name, note, price_cents FROM membership_plans WHERE active = 1 ORDER BY sort")).map((p) => ({ id: p.id as string, name: p.name as string, note: p.note as string | null, price_cents: Number(p.price_cents) }));
  const locations = (await q("SELECT id FROM locations WHERE active = 1")).map((r) => r.id as string);
  let ready = plans.length > 0;
  for (const p of plans) {
    for (const loc of locations) {
      if (!(await qv("SELECT 1 FROM membership_prices WHERE location_id = ? AND plan_id = ? AND price_cents = ?", [loc, p.id, p.price_cents]))) ready = false;
    }
  }
  return { ready, plans };
}

export async function startMembershipCheckout(req: Request, input: Record<string, any>) {
  if (!(await bookingOpen(input.preview))) fail(409, "Online signup is paused. Please call us to join.", { fallback: true });
  if (input.website) fail(400, "Invalid request.");

  const loc = await locationOrFail(input.location);
  const plan = await q1("SELECT * FROM membership_plans WHERE id = ? AND active = 1", [String(input.plan_id ?? "")]);
  if (!plan) fail(400, "Choose a plan.");
  const price = await q1("SELECT * FROM membership_prices WHERE location_id = ? AND plan_id = ? AND price_cents = ?", [loc.id, plan.id, plan.price_cents]);
  if (!price) fail(409, "Online signup is paused. Please call us to join.", { fallback: true });

  const c = input.customer && typeof input.customer === "object" ? input.customer : {};
  const name = cleanText(c.name, 120);
  const email = cleanText(c.email, 190).toLowerCase();
  const phone = cleanText(c.phone, 40);
  const plate = normalizePlate(String(input.plate ?? ""));
  const errors: Record<string, string> = {};
  if (Array.from(name).length < 2) errors.name = "Enter your name.";
  if (!validEmail(email)) errors.email = "Enter a valid email.";
  if (digits(phone).length < 10) errors.phone = "Enter a valid phone number.";
  if (plate.length < 2) errors.plate = "Enter your license plate.";
  if (Object.keys(errors).length) fail(422, "Please check your details.", { fields: errors });

  if (await qv("SELECT 1 FROM members WHERE plate = ? AND status IN ('active', 'past_due')", [plate])) {
    fail(409, "This plate already has an active membership. Call us if you need to change it.");
  }

  const ref = randomId();
  await q(
    `INSERT INTO members (public_id, location_id, plan_id, price_cents, status, name, email, phone, plate, vehicle_info, tracking_json, created_at)
     VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?)`,
    [ref, loc.id, plan.id, Number(plan.price_cents), name, email, phone, plate, cleanText(input.vehicle_info, 120) || null, JSON.stringify(trackingFrom(req, input)), nowUtc()],
  );

  const site = siteUrl(req);
  const meta = { member_ref: ref, location: loc.id, kind: "membership", plate };
  let session: { id: string; url: string };
  try {
    session = await stripeCall(stripeSecret(loc.id), "POST", "checkout/sessions", {
      mode: "subscription",
      customer_email: email,
      client_reference_id: ref,
      line_items: [{ price: price.stripe_price_id, quantity: 1 }],
      metadata: meta,
      subscription_data: { metadata: meta, description: `Pineapple membership — ${plan.name} — plate ${plate}` },
      expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
      success_url: `${site}/book/success/?member=${ref}`,
      cancel_url: `${site}/book/?type=membership&location=${loc.id}&cancelled=1`,
    }, `member-${ref}`);
  } catch (e) {
    await q("UPDATE members SET status = 'expired' WHERE public_id = ?", [ref]);
    throw e;
  }
  await q("UPDATE members SET stripe_session_id = ? WHERE public_id = ?", [session.id, ref]);
  return { checkout_url: session.url, ref };
}

/** Stripe subscription status → ours. */
function memberStatusFromStripe(s: string): string {
  if (s === "active" || s === "trialing") return "active";
  if (s === "past_due" || s === "unpaid") return "past_due";
  if (s === "canceled" || s === "incomplete_expired") return "canceled";
  return "pending";
}

async function findMember(locationId: string, ref: string | null | undefined, subscriptionId: string | null | undefined) {
  if (ref) {
    const m = await q1("SELECT * FROM members WHERE public_id = ? AND location_id = ?", [ref, locationId]);
    if (m) return m;
  }
  if (subscriptionId) {
    const m = await q1("SELECT * FROM members WHERE stripe_subscription_id = ? AND location_id = ?", [subscriptionId, locationId]);
    if (m) return m;
  }
  return null;
}

/** Membership-related Stripe events. Returns a short result, or null if the event isn't about memberships. */
export async function handleMembershipEvent(locationId: string, type: string, obj: any): Promise<string | null> {
  const teamTo = mailConfig().teamTo;
  if (type.startsWith("checkout.session.")) {
    if (obj.mode !== "subscription") return null;
    const m = await findMember(locationId, obj.metadata?.member_ref ?? obj.client_reference_id ?? null, null);
    if (!m) return "unknown-member";
    if (type === "checkout.session.expired") {
      await q("UPDATE members SET status = 'expired' WHERE id = ? AND status = 'pending'", [m.id]);
      return "member-expired";
    }
    if (type !== "checkout.session.completed" || obj.status !== "complete") return "ignored";
    const paid = obj.payment_status === "paid";
    await q("UPDATE members SET stripe_customer_id = ?, stripe_subscription_id = ?, status = ?, started_at = COALESCE(started_at, ?) WHERE id = ?", [
      obj.customer ?? null, obj.subscription ?? null, paid ? "active" : "pending", nowUtc(), m.id,
    ]);
    if (paid && m.status === "pending") await welcomeMember(Number(m.id));
    return "member-started";
  }

  if (type.startsWith("customer.subscription.")) {
    const m = await findMember(locationId, obj.metadata?.member_ref ?? null, obj.id ?? null);
    if (!m) return obj.metadata?.kind === "membership" ? "unknown-member" : null;
    const periodEnd = obj.current_period_end ?? obj.items?.data?.[0]?.current_period_end ?? null;
    const status = type === "customer.subscription.deleted" ? "canceled" : memberStatusFromStripe(String(obj.status ?? ""));
    await q(
      `UPDATE members SET status = ?, stripe_subscription_id = COALESCE(stripe_subscription_id, ?), stripe_customer_id = COALESCE(stripe_customer_id, ?),
              current_period_end = COALESCE(?, current_period_end), cancel_at_period_end = ?, canceled_at = ? WHERE id = ?`,
      [
        status, obj.id ?? null, obj.customer ?? null, utcFromTs(periodEnd), obj.cancel_at_period_end ? 1 : 0,
        status === "canceled" ? utcFromTs(obj.ended_at ?? obj.canceled_at ?? null) ?? nowUtc() : null, m.id,
      ],
    );
    if (status === "canceled" && m.status !== "canceled") {
      await sendMail(teamTo, `Membership ended: ${m.name} (${m.plate})`, `Membership ended.\n\n${await memberText(m)}\nThey are no longer an active member.\n`);
    }
    return `member-${status}`;
  }

  if (type === "invoice.paid" || type === "invoice.payment_failed") {
    const details = obj.parent?.subscription_details ?? {};
    const subId = obj.subscription ?? details.subscription ?? null;
    const m = await findMember(locationId, details.metadata?.member_ref ?? obj.subscription_details?.metadata?.member_ref ?? null, typeof subId === "string" ? subId : null);
    if (!m) return subId ? "unknown-member" : null;
    if (type === "invoice.paid") {
      const end = obj.lines?.data?.[0]?.period?.end ?? null;
      await q("UPDATE members SET status = 'active', current_period_end = COALESCE(?, current_period_end) WHERE id = ? AND status <> 'canceled'", [utcFromTs(end), m.id]);
      return "member-paid";
    }
    await q("UPDATE members SET status = 'past_due' WHERE id = ? AND status <> 'canceled'", [m.id]);
    if (m.status !== "past_due") {
      await sendMail(teamTo, `Membership payment failed: ${m.name} (${m.plate})`,
        `A monthly membership payment failed. Stripe will retry automatically.\nPlease contact the member to update their card.\n\n${await memberText(m)}`);
    }
    return "member-payment-failed";
  }
  return null;
}

export async function memberText(m: any): Promise<string> {
  const plan = (await qv<string>("SELECT name FROM membership_plans WHERE id = ?", [m.plan_id])) || m.plan_id;
  const loc = (await qv<string>("SELECT name FROM locations WHERE id = ?", [m.location_id])) || m.location_id;
  return `Name: ${m.name}\nPhone: ${m.phone}\nEmail: ${m.email}\nPlate: ${m.plate}` + (m.vehicle_info ? `\nVehicle: ${m.vehicle_info}` : "") +
    `\nPlan: ${plan} — ${money(Number(m.price_cents))}/month\nHome location (billing): ${loc}\n`;
}

async function welcomeMember(id: number) {
  const m = await q1("SELECT * FROM members WHERE id = ?", [id]);
  if (!m) return;
  const teamTo = mailConfig().teamTo;
  try {
    const text = await memberText(m);
    await sendMail(teamTo, `New member: ${m.name} (${m.plate})`, `New membership started (first month paid).\n\n${text}`, m.email);
    const first = String(m.name).split(" ")[0];
    await sendMail(m.email, "Welcome to Pineapple Autospa membership",
      `Hi ${first},\n\nWelcome! Your membership is active.\n\n${text}` +
      `\nYour membership works at both locations:\n  North Houston — 314 W Tidwell Rd\n  Montrose — 3603 S Shepherd Dr\n\n` +
      `Just tell us your name or plate when you arrive. Your plan renews monthly; to cancel or change it, reply to this email or call +1 346-200-5012.\n\n` +
      `See you soon,\nPineapple Autospa\n`, teamTo);
  } catch (e) {
    logError(`Welcome emails for member ${id} failed: ${(e as Error).message}`);
  }
  let t: Record<string, any> = {};
  try { t = JSON.parse(m.tracking_json ?? "{}") || {}; } catch {}
  await metaCapi("Subscribe", `member-${m.public_id}`, {
    currency: "USD", value: Math.round(Number(m.price_cents)) / 100, predicted_ltv: Math.round(Number(m.price_cents) * 12) / 100,
    content_ids: [`membership_${m.plan_id}`], location: m.location_id,
  }, { ...t, email: m.email, phone: m.phone }, t.source_url ?? null);
}

/** Staff cancel: at the end of the paid month (default) or immediately. */
export async function cancelMembership(id: number, immediately: boolean): Promise<string> {
  const m = await q1("SELECT * FROM members WHERE id = ?", [id]);
  if (!m || !m.stripe_subscription_id) return "No Stripe subscription on this member.";
  const key = stripeSecret(m.location_id);
  if (immediately) {
    await stripeCall(key, "DELETE", `subscriptions/${m.stripe_subscription_id}`);
    await q("UPDATE members SET status = 'canceled', canceled_at = ?, cancel_at_period_end = 0 WHERE id = ?", [nowUtc(), id]);
    return "Membership canceled now.";
  }
  const sub: any = await stripeCall(key, "POST", `subscriptions/${m.stripe_subscription_id}`, { cancel_at_period_end: "true" });
  const end = sub.current_period_end ?? sub.items?.data?.[0]?.current_period_end ?? null;
  await q("UPDATE members SET cancel_at_period_end = 1, current_period_end = COALESCE(?, current_period_end) WHERE id = ?", [utcFromTs(end), id]);
  return "Membership will end at the end of the paid month.";
}

export async function resumeMembership(id: number): Promise<string> {
  const m = await q1("SELECT * FROM members WHERE id = ?", [id]);
  if (!m || !m.stripe_subscription_id || m.status === "canceled") return "Only a membership that is still running can be resumed.";
  await stripeCall(stripeSecret(m.location_id), "POST", `subscriptions/${m.stripe_subscription_id}`, { cancel_at_period_end: "false" });
  await q("UPDATE members SET cancel_at_period_end = 0 WHERE id = ?", [id]);
  return "Cancellation undone — membership will keep renewing.";
}

export async function memberSummary(ref: string) {
  const m = await q1(
    `SELECT m.*, p.name AS plan_name, l.name AS location_name FROM members m
       JOIN membership_plans p ON p.id = m.plan_id JOIN locations l ON l.id = m.location_id WHERE m.public_id = ?`,
    [ref],
  );
  if (!m) return null;
  return { ref: m.public_id, status: m.status, first_name: String(m.name).split(" ")[0], plan: m.plan_name, price_cents: Number(m.price_cents), plate: m.plate, location: m.location_name };
}

