// Booking emails (team + customer) through Gmail SMTP, and Meta Conversions API events.
import { createHash } from "node:crypto";
import nodemailer from "nodemailer";
import { mailConfig, metaConfig } from "./config";
import { q, q1, setting } from "./db";
import { logError } from "./http";
import { appointmentLabel, money } from "./time";

/** Send a plain-text email. Never throws: a failed email is logged, the booking still stands. */
export async function sendMail(to: string, subject: string, text: string, replyTo?: string | null): Promise<boolean> {
  const m = mailConfig();
  if (!to) return false;
  if (m.driver === "log") {
    console.log(`[mail] to=${to} subject=${subject}\n${text}`);
    return true;
  }
  try {
    const t = nodemailer.createTransport({ host: m.host, port: m.port, secure: m.port === 465, auth: { user: m.user, pass: m.password } });
    await t.sendMail({ from: { name: m.fromName, address: m.from }, to, subject, text, replyTo: replyTo || undefined });
    return true;
  } catch (e) {
    logError(`SMTP to ${to} failed (${subject}): ${(e as Error).message}`);
    return false;
  }
}

export async function bookingWithItems(bookingId: number) {
  const b = await q1(
    `SELECT b.*, l.name AS location_name, l.address AS location_address
       FROM bookings b JOIN locations l ON l.id = b.location_id WHERE b.id = ?`,
    [bookingId],
  );
  if (!b) throw new Error(`Booking ${bookingId} not found`);
  b.items = await q("SELECT item_id, name, kind, price_cents, source FROM booking_items WHERE booking_id = ? ORDER BY id", [bookingId]);
  return b;
}

function bookingLinesText(b: { items: { name: string; source: string; price_cents: number }[] }) {
  return b.items.map((it) => `  - ${it.name}${it.source === "upgrade" ? " (upgraded)" : it.source === "addon" ? " (add-on)" : ""}: ${money(Number(it.price_cents))}\n`).join("");
}

export async function sendBookingEmails(bookingId: number) {
  const b = await bookingWithItems(bookingId);
  const when = appointmentLabel(b.starts_at);
  const lines = bookingLinesText(b as never);
  const policy = await setting("balance_policy", "");
  const team =
    `New booking confirmed (deposit paid)\n\n` +
    `Location: ${b.location_name} (${b.location_address})\n` +
    `When: ${when}\n\n` +
    `Customer: ${b.customer_name}\nPhone: ${b.customer_phone}\nEmail: ${b.customer_email}\n` +
    `Vehicle: ${String(b.vehicle_size).toUpperCase()}${b.vehicle_info ? ` — ${b.vehicle_info}` : ""}\n\n` +
    `Services:\n${lines}\n` +
    `Total: ${money(Number(b.subtotal_cents))}\nDeposit paid: ${money(Number(b.deposit_cents))}\nBalance due: ${money(Number(b.balance_cents))}\n` +
    (b.notes ? `\nNotes: ${b.notes}\n` : "") +
    `\nBooking ref: ${b.public_id}\n`;
  await sendMail(mailConfig().teamTo, `Booking: ${b.customer_name} — ${b.location_name}, ${when}`, team, b.customer_email);

  const customer =
    `Hi ${b.customer_name},\n\nYour appointment at Pineapple Autospa is confirmed.\n\n` +
    `When: ${when}\nWhere: ${b.location_name}, ${b.location_address}\n\n` +
    `Services:\n${lines}\n` +
    `Total: ${money(Number(b.subtotal_cents))}\nDeposit paid: ${money(Number(b.deposit_cents))}\nRemaining balance: ${money(Number(b.balance_cents))}\n` +
    (policy ? `${policy}\n` : "") +
    `\nNeed to change something? Just reply to this email.\n\nSee you soon,\nPineapple Autospa\n`;
  await sendMail(b.customer_email, `Your Pineapple Autospa booking — ${when}`, customer, mailConfig().teamTo);
}

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

/** Send one event to Meta's Conversions API. Silently skipped when not configured. */
export async function metaCapi(eventName: string, eventId: string, customData: Record<string, unknown>, user: Record<string, unknown> = {}, sourceUrl?: string | null) {
  const m = metaConfig();
  if (!m.pixelId || !m.token) return;
  const userData = Object.fromEntries(
    Object.entries({
      em: user.email ? [sha(String(user.email).trim().toLowerCase())] : null,
      ph: user.phone ? [sha(String(user.phone).replace(/\D+/g, ""))] : null,
      client_ip_address: user.ip ?? null,
      client_user_agent: user.ua ?? null,
      fbp: user.fbp ?? null,
      fbc: user.fbc ?? null,
    }).filter(([, v]) => v),
  );
  const payload: Record<string, unknown> = {
    data: [{ event_name: eventName, event_time: Math.floor(Date.now() / 1000), event_id: eventId, action_source: "website", event_source_url: sourceUrl || null, user_data: userData, custom_data: customData }],
  };
  if (m.testEventCode) payload.test_event_code = m.testEventCode;
  try {
    const res = await fetch(`https://graph.facebook.com/${m.graphVersion}/${m.pixelId}/events?access_token=${encodeURIComponent(m.token)}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: AbortSignal.timeout(8000),
    });
    if (res.status >= 400) logError(`Meta CAPI ${eventName} failed: ${res.status} ${await res.text()}`);
  } catch (e) {
    logError(`Meta CAPI ${eventName} error: ${(e as Error).message}`);
  }
}

