"use server";
// Every POST of the old PHP panel (handle_post in legacy-export/admin/index.php), as Server Actions.
// Next.js checks the Origin of every Server Action request; each action also re-checks the session.
import { redirect } from "next/navigation";
import { adminLogin } from "@/server/admin-auth";
import { fits, occupiedRanges } from "@/server/availability";
import { loadCatalog, priceCart } from "@/server/catalog";
import { lockLocation, q, qv, tx } from "@/server/db";
import { HttpError, logError } from "@/server/http";
import { cancelMembership, resumeMembership } from "@/server/membership";
import { locationOrFail, randomId, VEHICLE_SIZES } from "@/server/shop";
import { hhmm, minutesOf, nowUtc, validDay } from "@/server/time";
import { float, int } from "./_lib/format";
import { clientIp, flash, requireAdmin, setSession } from "./_lib/session";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "");
const has = (fd: FormData, k: string) => fd.get(k) !== null && fd.get(k) !== "";

/* ── login ── */

export async function loginAction(_prev: { error: string | null }, fd: FormData): Promise<{ error: string | null }> {
  const res = await adminLogin(str(fd, "email"), str(fd, "password"), await clientIp());
  if (!res.ok) return { error: res.error };
  await setSession(res.token);
  redirect("/admin/?p=bookings");
}

/* ── bookings ── */

export async function statusAction(fd: FormData) {
  await requireAdmin();
  const id = int(fd.get("id"));
  const status = str(fd, "status");
  if (["confirmed", "completed", "no_show", "cancelled"].includes(status)) {
    await q("UPDATE bookings SET status = ? WHERE id = ?", [status, id]);
    await flash(`Booking marked ${status.replace(/_/g, " ")}.` + (status === "cancelled" ? " Refund the deposit in Stripe if needed." : ""));
  }
  redirect(`/admin/?p=booking&id=${id}`);
}

export async function manualBookingAction(fd: FormData) {
  await requireAdmin();
  const notSaved = async (msg: string): Promise<never> => {
    await flash(`Not saved: ${msg}`, "warn");
    redirect("/admin/?p=new");
  };

  const extras = [...fd.keys()].map((k) => /^extras\[(.+)\]$/.exec(k)?.[1]).filter((x): x is string => !!x);
  let id: number;
  try {
    const cart = await priceCart(await loadCatalog(), str(fd, "vehicle_size"), str(fd, "package_id"), extras);
    const loc = await locationOrFail(str(fd, "location"));
    const day = str(fd, "date");
    const time = str(fd, "time");
    const name = str(fd, "name").trim();
    if (!validDay(day) || !/^\d{2}:\d{2}$/.test(time) || name === "") return notSaved("date, time and name are required.");
    const end = Math.min(minutesOf(time) + cart.duration_min, 23 * 60 + 59);

    const newId = await tx(async (db) => {
      await lockLocation(db, loc.id);
      const free = fits(await occupiedRanges(loc.id, day, db), minutesOf(time), end, Number(loc.capacity));
      if (!free && !has(fd, "override")) return null;
      const bid = await qv<number>(
        `INSERT INTO bookings (public_id, location_id, status, starts_at, ends_at, vehicle_size, vehicle_info, customer_name, customer_email,
              customer_phone, notes, subtotal_cents, deposit_cents, balance_cents, hold_expires_at, flow_version, created_at)
           VALUES (?, ?, 'confirmed', ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'manual', ?) RETURNING id`,
        [
          randomId(), loc.id, `${day} ${time}`, `${day} ${hhmm(end)}`, cart.vehicle_size, str(fd, "vehicle_info").trim() || null,
          name, str(fd, "email").trim().toLowerCase(), str(fd, "phone").trim(), str(fd, "notes").trim() || null,
          cart.subtotal_cents, cart.subtotal_cents, nowUtc(), nowUtc(),
        ],
        db,
      );
      for (const l of cart.lines) {
        await q("INSERT INTO booking_items (booking_id, item_id, name, kind, price_cents, source) VALUES (?, ?, ?, ?, ?, ?)", [bid, l.item_id, l.name, l.kind, l.price_cents, l.source], db);
      }
      return Number(bid);
    });
    if (newId === null) return notSaved('that time is full. Tick "book anyway" to overbook.');
    id = newId;
  } catch (e) {
    if (e instanceof HttpError) return notSaved(e.message);
    throw e;
  }
  await flash("Phone booking added. It now blocks that time online.");
  redirect(`/admin/?p=booking&id=${id}`);
}

/* ── schedule ── */

export async function scheduleAction(fd: FormData) {
  await requireAdmin();
  const loc = await locationOrFail(str(fd, "location")).catch(() => null);
  if (!loc) redirect("/admin/?p=schedule");
  await tx(async (db) => {
    await q("UPDATE locations SET capacity = ?, slot_minutes = ?, lead_minutes = ?, horizon_days = ? WHERE id = ?", [
      Math.max(0, int(fd.get("capacity"))), Math.max(5, int(fd.get("slot_minutes"))), Math.max(0, int(fd.get("lead_minutes"))), Math.max(1, int(fd.get("horizon_days"))), loc.id,
    ], db);
    await q("DELETE FROM opening_hours WHERE location_id = ?", [loc.id], db);
    for (let d = 0; d < 7; d++) {
      const opens = str(fd, `opens[${d}]`);
      const closes = str(fd, `closes[${d}]`);
      if (has(fd, `open[${d}]`) && /^\d{2}:\d{2}$/.test(opens) && /^\d{2}:\d{2}$/.test(closes) && opens < closes) {
        await q("INSERT INTO opening_hours (location_id, weekday, opens, closes) VALUES (?, ?, ?, ?)", [loc.id, d, opens, closes], db);
      }
    }
  });
  await flash(`${loc.name} schedule saved.`);
  redirect("/admin/?p=schedule");
}

export async function blackoutAddAction(fd: FormData) {
  await requireAdmin();
  const day = str(fd, "day");
  const loc = str(fd, "location");
  if (validDay(day)) {
    await q("INSERT INTO blackout_dates (location_id, day, reason) VALUES (?, ?, ?)", [loc === "all" ? null : loc, day, str(fd, "reason").trim() || null]);
    await flash(`Closed on ${day}.`);
  }
  redirect("/admin/?p=schedule");
}

export async function blackoutDeleteAction(fd: FormData) {
  await requireAdmin();
  await q("DELETE FROM blackout_dates WHERE id = ?", [int(fd.get("id"))]);
  await flash("Closed date removed.");
  redirect("/admin/?p=schedule");
}

/* ── prices ── */

export async function pricesAction(fd: FormData) {
  await requireAdmin();
  // item[<id>][active|duration|sedan|suv|truck]
  const rows = new Map<string, Record<string, string>>();
  for (const [k, v] of fd.entries()) {
    const m = /^item\[(.+)\]\[(\w+)\]$/.exec(k);
    if (!m) continue;
    if (!rows.has(m[1])) rows.set(m[1], {});
    rows.get(m[1])![m[2]] = String(v);
  }
  await tx(async (db) => {
    for (const [id, row] of rows) {
      if (!(await qv("SELECT 1 FROM items WHERE id = ?", [id], db))) continue;
      await q("UPDATE items SET active = ?, duration_min = ? WHERE id = ?", [row.active ? 1 : 0, Math.max(5, int(row.duration)), id], db);
      for (const size of VEHICLE_SIZES) {
        if (row[size] === undefined || row[size] === "") continue;
        const cents = Math.round(float(row[size]) * 100);
        await q("DELETE FROM item_prices WHERE item_id = ? AND vehicle_size = ?", [id, size], db);
        await q("INSERT INTO item_prices (item_id, vehicle_size, price_cents) VALUES (?, ?, ?)", [id, size, Math.max(0, cents)], db);
      }
    }
  });
  await flash("Services and prices saved. New bookings use them right away.");
  redirect("/admin/?p=prices");
}

/* ── settings ── */

export async function settingsAction(fd: FormData) {
  await requireAdmin();
  const values: Record<string, string> = {
    booking_enabled: has(fd, "booking_enabled") ? "1" : "0",
    deposit_percent: String(Math.max(0, Math.min(100, float(fd.get("deposit_percent"))))),
    hold_minutes: String(Math.max(31, int(fd.get("hold_minutes")))),
    balance_policy: str(fd, "balance_policy").trim(),
    start_until_close: has(fd, "start_until_close") ? "1" : "0",
  };
  await tx(async (db) => {
    for (const [k, v] of Object.entries(values)) {
      await q("DELETE FROM settings WHERE k = ?", [k], db);
      await q("INSERT INTO settings (k, v) VALUES (?, ?)", [k, v], db);
    }
  });
  await flash(values.booking_enabled === "1" ? "Saved. Online booking is ON." : "Saved. Online booking is OFF — customers see the request form.");
  redirect("/admin/?p=settings");
}

/* ── members ── */

/** Turn a Stripe/config failure into something staff can act on. */
function friendlyStripeError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/No Stripe secret key/i.test(msg)) return "Stripe is not set up for this member's home location on this server (missing secret key). Nothing was changed.";
  if (/abort|timeout|fetch failed|ENOTFOUND|ECONN/i.test(msg)) return "Could not reach Stripe. Nothing was changed — try again in a minute.";
  const m = /^Stripe \w+ [^:]+: (.*)$/s.exec(msg);
  return `Stripe did not accept that: ${m ? m[1] : msg}`;
}

export async function memberAction(fd: FormData) {
  await requireAdmin();
  const a = str(fd, "action");
  const id = int(fd.get("id"));
  if (["member_cancel_end", "member_cancel_now", "member_resume"].includes(a)) {
    try {
      const msg = a === "member_resume" ? await resumeMembership(id) : await cancelMembership(id, a === "member_cancel_now");
      await flash(msg);
    } catch (e) {
      logError(`Admin member action ${a} #${id}: ${e instanceof Error ? e.message : String(e)}`);
      await flash(friendlyStripeError(e), "warn");
    }
  }
  redirect(`/admin/?p=member&id=${id}`);
}
