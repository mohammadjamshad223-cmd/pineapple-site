// The booking server, at the same addresses the old Hostinger PHP API used (/api/catalog.php, /api/webhook.php, …),
// so Stripe's webhook settings and every link keep working unchanged.
import type { NextRequest } from "next/server";
import { availableSlots } from "@/server/availability";
import { bookingSummary, handleStripeEvent, releaseBooking, startCheckout } from "@/server/booking";
import { catalogResponse, loadCatalog, priceCart, upsellsFor } from "@/server/catalog";
import { stripeWebhookSecret } from "@/server/config";
import { q } from "@/server/db";
import { fail, json, jsonIn, run } from "@/server/http";
import { memberSummary, startMembershipCheckout } from "@/server/membership";
import { metaCapi } from "@/server/notify";
import { locationOrFail, randomId, trackingFrom } from "@/server/shop";
import { verifyWebhook } from "@/server/stripe";
import { addDays, nowUtc, validDay } from "@/server/time";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Ctx = { params: Promise<{ file: string }> };
const REF = /^[a-f0-9]{24}$/;
const list = (v: string | null) => (v ?? "").split(",").filter(Boolean);
const UPSELL_META_EVENTS: Record<string, string> = { view: "UpsellView", accept: "UpsellAccept", decline: "UpsellDecline" };

const GET_HANDLERS: Record<string, (req: NextRequest) => Promise<Response>> = {
  "catalog.php": async (req) => json(await catalogResponse(req.nextUrl.searchParams.get("preview"))),

  // ?vehicle_size=&package_id=&extras=a,b → the priced cart, the single next-tier upgrade (or null), and the add-on list.
  "upsells.php": async (req) => {
    const p = req.nextUrl.searchParams;
    const size = p.get("vehicle_size") ?? "";
    const pkg = p.get("package_id") ?? "";
    const extras = list(p.get("extras"));
    const cat = await loadCatalog();
    const cart = await priceCart(cat, size, pkg, extras);
    return json({ cart, ...upsellsFor(cat, size, pkg, extras) });
  },

  // ?location=&package_id=&extras=&date=YYYY-MM-DD, or &from=…&days=7 for a week view.
  "availability.php": async (req) => {
    const p = req.nextUrl.searchParams;
    const loc = await locationOrFail(p.get("location"));
    // Duration comes from the real items, so a 6-hour ceramic job only fits where 6 hours are free.
    const duration = (await priceCart(await loadCatalog(), "sedan", p.get("package_id") ?? "", list(p.get("extras")))).duration_min;
    const from = p.get("from") ?? p.get("date") ?? "";
    if (!validDay(from)) fail(400, "Choose a date.");
    const days = p.has("date") ? 1 : Math.max(1, Math.min(14, parseInt(p.get("days") ?? "7", 10) || 0));
    const out: Record<string, string[]> = {};
    for (let i = 0; i < days; i++) {
      const day = addDays(from, i);
      out[day] = await availableSlots(loc, day, duration);
    }
    return json({ location: loc.id, duration_min: duration, days: out });
  },

  "booking.php": async (req) => {
    const ref = req.nextUrl.searchParams.get("ref") ?? "";
    const s = REF.test(ref) ? await bookingSummary(ref) : null;
    if (!s) fail(404, "Booking not found.");
    return json(s);
  },

  "member.php": async (req) => {
    const ref = req.nextUrl.searchParams.get("ref") ?? "";
    const s = REF.test(ref) ? await memberSummary(ref) : null;
    if (!s) fail(404, "Membership not found.");
    return json(s);
  },
};

const POST_HANDLERS: Record<string, (req: NextRequest) => Promise<Response>> = {
  "checkout.php": async (req) => json(await startCheckout(req, await jsonIn(req))),
  "membership-checkout.php": async (req) => json(await startMembershipCheckout(req, await jsonIn(req))),

  "release.php": async (req) => {
    const ref = String((await jsonIn(req)).ref ?? "");
    if (!REF.test(ref)) fail(400, "Invalid reference.");
    return json({ status: await releaseBooking(ref) });
  },

  // Upsell funnel events → our report and Meta CAPI (the browser Pixel sends the same event_id, so Meta de-duplicates).
  "track.php": async (req) => {
    const input = await jsonIn(req);
    const loc = await locationOrFail(input.location);
    const visit = String(input.visit_id ?? "").replace(/[^A-Za-z0-9_-]/g, "") || "unknown";
    const events = (Array.isArray(input.events) ? input.events : []).slice(0, 25) as Record<string, unknown>[];
    const { items } = await loadCatalog();
    const user = trackingFrom(req, {});
    let stored = 0;
    for (const ev of events) {
      const trigger = String(ev.trigger_item_id ?? "");
      const offer = String(ev.offer_item_id ?? "");
      const action = String(ev.action ?? "");
      const screen = String(ev.screen ?? "");
      if (!items.has(trigger) || !items.has(offer) || !UPSELL_META_EVENTS[action] || !["upgrade", "addons"].includes(screen)) continue;
      await q("INSERT INTO upsell_events (location_id, trigger_item_id, offer_item_id, screen, action, visit_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [loc.id, trigger, offer, screen, action, visit.slice(0, 64), nowUtc()]);
      stored++;
      const eventId = String(ev.event_id ?? "").replace(/[^A-Za-z0-9_-]/g, "") || randomId();
      await metaCapi(UPSELL_META_EVENTS[action], eventId, {
        location: loc.id, service: trigger, offer, screen, currency: "USD", value: Math.round(items.get(offer)!.prices.sedan ?? 0) / 100,
      }, user, String(input.source_url ?? "") || null);
    }
    return json({ stored });
  },

  // POST /api/webhook.php?location=tidwell — one endpoint per Stripe account, each with its own signing secret.
  "webhook.php": async (req) => {
    const locationId = req.nextUrl.searchParams.get("location") ?? "";
    const secret = stripeWebhookSecret(locationId);
    if (!secret) fail(400, "Unknown location.");
    const payload = await req.text();
    const event = verifyWebhook(payload, req.headers.get("stripe-signature") ?? "", secret);
    if (!event) fail(400, "Invalid signature.");
    return json({ received: true, result: await handleStripeEvent(locationId, event) });
  },
};

export async function GET(req: NextRequest, { params }: Ctx) {
  const { file } = await params;
  return run(async () => {
    const h = GET_HANDLERS[file];
    if (!h) fail(POST_HANDLERS[file] ? 405 : 404, POST_HANDLERS[file] ? "Use POST." : "Not found.");
    return h(req);
  });
}

export async function POST(req: NextRequest, { params }: Ctx) {
  const { file } = await params;
  return run(async () => {
    const h = POST_HANDLERS[file];
    if (!h) fail(GET_HANDLERS[file] ? 405 : 404, GET_HANDLERS[file] ? "Use GET." : "Not found.");
    return h(req);
  });
}
