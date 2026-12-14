// End-to-end tests of the booking server against a real Postgres, with Stripe's API stubbed.
// Run: DATABASE_URL=postgres://… npm test   (the database is wiped and re-seeded)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, beforeEach, test } from "node:test";
import { pool, q, q1 } from "../src/server/db";
import { bookingSummary, handleStripeEvent, releaseBooking, startCheckout } from "../src/server/booking";
import { availableSlots } from "../src/server/availability";
import { locationOrFail } from "../src/server/shop";
import { handleMembershipEvent, memberSummary, startMembershipCheckout } from "../src/server/membership";
import { formEncode, verifyWebhook } from "../src/server/stripe";
import { createHmac } from "node:crypto";
import { HttpError } from "../src/server/http";
import { addDays, wallClock } from "../src/server/time";

process.env.MAIL_DRIVER = "log";
process.env.MAIL_TEAM_TO = "team@example.test";
process.env.STRIPE_SECRET_KEY_SHEPHERD = "sk_test_dummy_shepherd";
process.env.STRIPE_SECRET_KEY_TIDWELL = "sk_test_dummy_tidwell";
process.env.SITE_URL = "https://www.pineappleautospa.com";

type Call = { method: string; url: string; body: string; headers: Record<string, string> };
let calls: Call[] = [];
let stripeFails = false;
const realFetch = globalThis.fetch;
const mails: string[] = [];
const origLog = console.log;

before(async () => {
  const sql = readFileSync("db/schema.sql", "utf8") + readFileSync("db/seed.sql", "utf8");
  await pool().query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
  await pool().query(sql);
  await q("INSERT INTO membership_prices (location_id, plan_id, price_cents, stripe_price_id) SELECT l.id, p.id, p.price_cents, 'price_test_' || l.id || '_' || p.id FROM locations l, membership_plans p");
  console.log = (...a: unknown[]) => { const s = a.join(" "); if (s.startsWith("[mail]")) mails.push(s); else origLog(...a); };
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (!url.startsWith("https://api.stripe.com/")) throw new Error(`unexpected fetch ${url}`);
    calls.push({ method: init?.method ?? "GET", url, body: String(init?.body ?? ""), headers: init?.headers as Record<string, string> });
    if (stripeFails) return new Response(JSON.stringify({ error: { message: "boom" } }), { status: 500 });
    if (url.includes("/expire")) return new Response(JSON.stringify({ id: "cs_x", status: "expired" }));
    if (url.includes("/subscriptions/")) return new Response(JSON.stringify({ id: "sub_1", current_period_end: 1893456000 }));
    return new Response(JSON.stringify({ id: `cs_test_${calls.length}`, url: `https://checkout.stripe.com/c/pay/cs_test_${calls.length}` }));
  }) as typeof fetch;
});
after(async () => {
  globalThis.fetch = realFetch;
  console.log = origLog;
  await pool().end();
});
beforeEach(() => { calls = []; stripeFails = false; mails.length = 0; });

const req = () => new Request("https://www.pineappleautospa.com/api/checkout.php", { method: "POST", headers: { "user-agent": "test", "x-forwarded-for": "1.2.3.4", cookie: "_fbp=fb.1.2" } });
const tomorrow = () => addDays(wallClock().day, 1);
const body = (over: Record<string, unknown> = {}) => ({
  location: "shepherd", vehicle_size: "suv", package_id: "starter", extra_ids: [], date: tomorrow(), time: "10:00",
  customer: { name: "Test Person", email: "Test@Example.com", phone: "(346) 555-0100" }, vehicle_info: "Gray Tahoe", notes: "hi", ...over,
});
const params = (b: string) => new URLSearchParams(b);
const ev = (id: string, type: string, object: Record<string, unknown>) => ({ id, type, data: { object } });

test("checkout: re-prices on the server, holds the slot, opens a Stripe deposit session", async () => {
  const out = await startCheckout(req(), body({ extra_ids: ["clay_bar"] }));
  assert.match(out.checkout_url, /^https:\/\/checkout\.stripe\.com\//);
  assert.match(out.ref, /^[a-f0-9]{24}$/);
  const b = await q1("SELECT * FROM bookings WHERE public_id = ?", [out.ref]);
  assert.equal(b!.status, "pending");
  assert.equal(b!.customer_email, "test@example.com");
  assert.equal(b!.starts_at, `${tomorrow()} 10:00`);
  assert.equal(b!.deposit_cents, Math.round(b!.subtotal_cents * 0.1));
  assert.equal(b!.stripe_session_id, "cs_test_1");
  const items = await q("SELECT item_id, source FROM booking_items WHERE booking_id = ? ORDER BY id", [b!.id]);
  assert.deepEqual(items.map((i) => i.item_id), ["starter", "clay_bar"]);
  // What goes to Stripe: right account, idempotency key, deposit amount, return links
  const c = calls[0];
  assert.equal(c.headers.Authorization, "Bearer sk_test_dummy_shepherd");
  assert.equal(c.headers["Idempotency-Key"], `checkout-${out.ref}`);
  const p = params(c.body);
  assert.equal(p.get("mode"), "payment");
  assert.equal(p.get("line_items[0][price_data][unit_amount]"), String(b!.deposit_cents));
  assert.equal(p.get("metadata[booking_ref]"), out.ref);
  assert.equal(p.get("success_url"), `https://www.pineappleautospa.com/book/success/?ref=${out.ref}`);
  assert.equal(p.get("cancel_url"), `https://www.pineappleautospa.com/book/?cancelled=${out.ref}`);
  assert.match(p.get("line_items[0][price_data][product_data][name]")!, /Booking deposit \(10%\) — Pineapple Autospa Montrose/);
  assert.equal(JSON.parse(b!.tracking_json).fbp, "fb.1.2");
});

test("checkout: field errors, honeypot, unknown service", async () => {
  await assert.rejects(startCheckout(req(), body({ customer: { name: "A", email: "nope", phone: "123" } })), (e: HttpError) => e.status === 422 && Object.keys(e.extra.fields as object).length === 3);
  await assert.rejects(startCheckout(req(), body({ website: "spam" })), (e: HttpError) => e.status === 400);
  await assert.rejects(startCheckout(req(), body({ package_id: "nope" })), (e: HttpError) => e.message === "Choose a service.");
  await assert.rejects(startCheckout(req(), body({ extra_ids: ["leather_condition"], package_id: "executive" })), (e: HttpError) => /already included/.test(e.message));
});

test("checkout: if Stripe fails, the slot is freed again", async () => {
  stripeFails = true;
  await assert.rejects(startCheckout(req(), body({ time: "11:00" })));
  const b = await q1("SELECT status FROM bookings WHERE starts_at = ?", [`${tomorrow()} 11:00`]);
  assert.equal(b!.status, "cancelled");
});

test("capacity: two customers racing for the last bay — exactly one wins", async () => {
  await q("UPDATE locations SET capacity = 1 WHERE id = 'tidwell'");
  const results = await Promise.allSettled([1, 2, 3].map(() => startCheckout(req(), body({ location: "tidwell", time: "14:00" }))));
  const ok = results.filter((r) => r.status === "fulfilled").length;
  const taken = results.filter((r) => r.status === "rejected" && (r.reason as HttpError).extra?.slot_taken).length;
  assert.equal(ok, 1);
  assert.equal(taken, 2);
  const loc = await locationOrFail("tidwell");
  const slots = await availableSlots(loc, tomorrow(), 45);
  assert.ok(!slots.includes("14:00") && !slots.includes("13:30"), "held slot and overlaps are gone");
  await q("UPDATE locations SET capacity = 0 WHERE id = 'tidwell'");
});

test("webhook: paid session confirms the booking once, emails go out, retries are ignored", async () => {
  const out = await startCheckout(req(), body({ time: "12:00" }));
  const b = await q1("SELECT * FROM bookings WHERE public_id = ?", [out.ref]);
  const session = { id: "cs_test_x", mode: "payment", payment_status: "paid", amount_total: b!.deposit_cents, payment_intent: "pi_123", client_reference_id: out.ref, metadata: { booking_ref: out.ref, location: "shepherd" } };
  assert.equal(await handleStripeEvent("shepherd", ev("evt_1", "checkout.session.completed", session)), "confirmed");
  assert.equal(await handleStripeEvent("shepherd", ev("evt_1", "checkout.session.completed", session)), "duplicate");
  assert.equal(await handleStripeEvent("shepherd", ev("evt_2", "checkout.session.completed", session)), "already-confirmed");
  const after = await q1("SELECT status, paid_at, stripe_payment_intent FROM bookings WHERE public_id = ?", [out.ref]);
  assert.equal(after!.status, "confirmed");
  assert.equal(after!.stripe_payment_intent, "pi_123");
  assert.ok(after!.paid_at);
  assert.equal(mails.length, 2, "team + customer email");
  assert.match(mails[0], /to=team@example.test subject=Booking: Test Person — Montrose/);
  assert.match(mails[1], /to=test@example.com subject=Your Pineapple Autospa booking/);
  // the other shop's webhook can't confirm this shop's booking
  assert.equal(await handleStripeEvent("tidwell", ev("evt_3", "checkout.session.completed", session)), "unknown");
  const s = await bookingSummary(out.ref);
  assert.equal(s!.status, "confirmed");
  assert.equal(s!.first_name, "Test");
  assert.match(s!.when, /at 12:00 PM$/);
});

test("webhook: unpaid and expired sessions", async () => {
  const out = await startCheckout(req(), body({ time: "15:00" }));
  const base = { mode: "payment", metadata: { booking_ref: out.ref } };
  assert.equal(await handleStripeEvent("shepherd", ev("evt_u", "checkout.session.completed", { ...base, payment_status: "unpaid" })), "unpaid");
  assert.equal(await handleStripeEvent("shepherd", ev("evt_e", "checkout.session.expired", base)), "expired");
  assert.equal((await q1("SELECT status FROM bookings WHERE public_id = ?", [out.ref]))!.status, "expired");
});

test("release: customer backs out of Stripe — session expired, slot freed", async () => {
  const out = await startCheckout(req(), body({ time: "16:00" }));
  assert.equal(await releaseBooking(out.ref), "cancelled");
  assert.ok(calls.some((c) => c.url.endsWith("/expire")));
  assert.equal(await releaseBooking(out.ref), "cancelled", "second call just reports the status");
  // Stripe refuses to expire (already paid) → keep it pending, let the webhook decide
  const out2 = await startCheckout(req(), body({ time: "16:30" }));
  stripeFails = true;
  assert.equal(await releaseBooking(out2.ref), "pending");
});

test("webhook signature: valid, tampered, stale", () => {
  const secret = "whsec_abc";
  const payload = JSON.stringify({ id: "evt_s", type: "x" });
  const t = Math.floor(Date.now() / 1000);
  const sig = createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex");
  assert.equal(verifyWebhook(payload, `t=${t},v1=${sig}`, secret)?.id, "evt_s");
  assert.equal(verifyWebhook(payload + " ", `t=${t},v1=${sig}`, secret), null);
  assert.equal(verifyWebhook(payload, `t=${t - 600},v1=${sig}`, secret), null);
  assert.equal(verifyWebhook(payload, `t=${t},v1=${sig}`, "whsec_other"), null);
});

test("form encoding matches PHP http_build_query", () => {
  assert.equal(decodeURIComponent(formEncode({ a: [{ b: { c: 1 } }], d: null, e: "x y" })), "a[0][b][c]=1&e=x y");
});

test("membership: signup → paid → renewal → payment failed → canceled", async () => {
  const m = await startMembershipCheckout(req(), { location: "tidwell", plan_id: "suv", plate: "abc-1234", customer: { name: "Mem Ber", email: "m@example.com", phone: "3465550101" } });
  const p = params(calls[0].body);
  assert.equal(p.get("mode"), "subscription");
  assert.equal(p.get("line_items[0][price]"), "price_test_tidwell_suv");
  assert.equal(p.get("subscription_data[metadata][plate]"), "ABC1234");
  assert.equal(calls[0].headers.Authorization, "Bearer sk_test_dummy_tidwell");

  const done = { mode: "subscription", status: "complete", payment_status: "paid", customer: "cus_1", subscription: "sub_1", client_reference_id: m.ref, metadata: { member_ref: m.ref, kind: "membership" } };
  assert.equal(await handleMembershipEvent("tidwell", "checkout.session.completed", done), "member-started");
  assert.equal((await memberSummary(m.ref))!.status, "active");
  assert.equal(mails.length, 2, "team + welcome email");

  await assert.rejects(startMembershipCheckout(req(), { location: "shepherd", plan_id: "sedan", plate: "ABC 1234", customer: { name: "Dup Licate", email: "d@example.com", phone: "3465550102" } }), /already has an active membership/);

  assert.equal(await handleMembershipEvent("tidwell", "invoice.payment_failed", { subscription: "sub_1" }), "member-payment-failed");
  assert.equal((await memberSummary(m.ref))!.status, "past_due");
  assert.equal(await handleMembershipEvent("tidwell", "invoice.paid", { subscription: "sub_1", lines: { data: [{ period: { end: 1893456000 } }] } }), "member-paid");
  const row = await q1("SELECT status, current_period_end FROM members WHERE public_id = ?", [m.ref]);
  assert.equal(row!.status, "active");
  assert.equal(row!.current_period_end, "2030-01-01 00:00:00");
  assert.equal(await handleMembershipEvent("tidwell", "customer.subscription.deleted", { id: "sub_1", status: "canceled", ended_at: 1893456000 }), "member-canceled");
  assert.equal((await memberSummary(m.ref))!.status, "canceled");
  // a booking event isn't a membership event
  assert.equal(await handleMembershipEvent("tidwell", "checkout.session.completed", { mode: "payment" }), null);
});
