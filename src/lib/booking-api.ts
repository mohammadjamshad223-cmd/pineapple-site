"use client";
// Browser-side client for the booking server. Request and response shapes match the old site exactly,
// so the same server (today: the PHP API on Hostinger; later: our own API on Vercel) works unchanged.
import type { Catalog, VehicleSize } from "@/lib/catalog";

const BASE = process.env.NEXT_PUBLIC_BOOKING_API_BASE ?? "/api/booking";

export class ApiError extends Error {
  status: number;
  data: Record<string, unknown> & { fields?: Record<string, string>; slot_taken?: boolean; fallback?: boolean };
  constructor(status: number, data: ApiError["data"] | null) {
    super((data?.error as string) || "Something went wrong. Please try again.");
    this.status = status;
    this.data = data || {};
  }
}

async function call<T>(path: string, opts: { method?: string; body?: unknown; keepalive?: boolean } = {}): Promise<T> {
  const res = await fetch(`${BASE}/${path}`, {
    method: opts.method ?? "GET",
    keepalive: opts.keepalive,
    headers: opts.body ? { "Content-Type": "application/json" } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {}
  if (!res.ok) throw new ApiError(res.status, data as ApiError["data"]);
  return data as T;
}

const qs = (o: Record<string, string | number | undefined>) =>
  new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== "") as [string, string][]).toString();

export type CartLine = { item_id: string; name: string; kind: string; price_cents: number; source: string };
export type Upsells = {
  cart: { vehicle_size: VehicleSize; lines: CartLine[]; subtotal_cents: number; deposit_percent: number; deposit_cents: number; balance_cents: number; duration_min: number };
  upgrade: { item_id: string; name: string; description: string; price_cents: number; base_price_cents: number; difference_cents: number } | null;
  addons: { item_id: string; name: string; description: string | null; category: string; price_cents: number; featured: boolean; selected: boolean }[];
};
export type Availability = { location: string; duration_min: number; days: Record<string, string[]> };
export type BookingStatus = {
  ref: string; status: string; first_name: string; when: string;
  location: { name: string; address: string };
  items: { item_id: string; name: string; price_cents: number }[];
  subtotal_cents: number; deposit_cents: number; balance_cents: number;
};
export type MemberStatus = { ref: string; status: string; first_name: string; plan: string; plate: string; location: string; price_cents: number };

export const api = {
  catalog: (preview?: string) => call<Catalog>(`catalog.php?${qs({ preview })}`),
  upsells: (vehicle: VehicleSize, packageId: string, extras: string[] = []) =>
    call<Upsells>(`upsells.php?${qs({ vehicle_size: vehicle, package_id: packageId, extras: extras.join(",") })}`),
  availability: (location: string, packageId: string, extras: string[], from: string, days = 14) =>
    call<Availability>(`availability.php?${qs({ location, package_id: packageId, extras: extras.join(","), from, days })}`),
  checkout: (body: unknown) => call<{ checkout_url: string }>("checkout.php", { method: "POST", body }),
  release: (ref: string) => call("release.php", { method: "POST", body: { ref } }),
  booking: (ref: string) => call<BookingStatus>(`booking.php?${qs({ ref })}`),
  membershipCheckout: (body: unknown) => call<{ checkout_url: string }>("membership-checkout.php", { method: "POST", body }),
  member: (ref: string) => call<MemberStatus>(`member.php?${qs({ ref })}`),
  track: (body: unknown) => call("track.php", { method: "POST", body, keepalive: true }),
};

export const storage = {
  get(k: string) { try { return window.localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { window.localStorage.setItem(k, v); } catch {} },
  remove(k: string) { try { window.localStorage.removeItem(k); } catch {} },
};

export function newId() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID().replace(/-/g, "")
    : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function cookie(name: string) {
  const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return m ? decodeURIComponent(m[1]) : undefined;
}
/** Meta click/browser IDs, sent with checkout so the server can attribute purchases (same as old site). */
export function metaCookies() {
  return { fbp: cookie("_fbp"), fbc: cookie("_fbc") };
}

const FB_UPSELL = { view: "UpsellView", accept: "UpsellAccept", decline: "UpsellDecline" } as const;
export type UpsellEvent = { trigger_item_id: string; offer_item_id: string; screen: "upgrade" | "addons"; action: keyof typeof FB_UPSELL };

/** Same upsell analytics the old site sent: Meta custom events + a row per event to track.php. */
export function trackUpsell(location: string, events: UpsellEvent[]) {
  if (!events.length) return;
  const withIds = events.map((e) => ({ ...e, event_id: newId() }));
  withIds.forEach((e) =>
    window.fbq?.("trackCustom", FB_UPSELL[e.action], { location, service: e.trigger_item_id, offer: e.offer_item_id, screen: e.screen }, { eventID: e.event_id }),
  );
  let visit = storage.get("pineapple_visit");
  if (!visit) { visit = newId(); storage.set("pineapple_visit", visit); }
  api.track({ location, visit_id: visit, source_url: window.location.href, events: withIds }).catch(() => {});
}

export function shopToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}
export function addDays(day: string, n: number) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function formatDay(day: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric" }) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });
}
export function formatTime(t: string) {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
