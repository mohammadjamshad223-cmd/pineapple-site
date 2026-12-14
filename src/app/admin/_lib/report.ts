// Upsell report numbers (PHP page_report), shared by the page and the CSV download.
import { q, qv } from "@/server/db";
import { SHOP_TZ, utcStamp } from "@/server/time";

export type Funnel = { location: string; screen: string; service: string; offer: string; view: number; accept: number; decline: number };
export type Money = { bookings: number; booked: number; deposits: number; upgrades: number; upgrade_value: number; addons: number; addon_value: number };
export const EMPTY_MONEY: Money = { bookings: 0, booked: 0, deposits: 0, upgrades: 0, upgrade_value: 0, addons: 0, addon_value: 0 };

/** UTC stamp of Houston midnight on the 1st of `month` ('YYYY-MM'). */
export function houstonMonthStartUtc(month: string): string {
  const [y, m] = month.split("-").map(Number);
  // Find the UTC instant whose Houston wall time is y-m-01 00:00 (offset is -5 or -6 h).
  const guess = Date.UTC(y, m - 1, 1, 0, 0, 0);
  for (const off of [5, 6]) {
    const t = new Date(guess + off * 3600_000);
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: SHOP_TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(t).map((x) => [x.type, x.value]));
    if (`${p.year}-${p.month}-${p.day} ${p.hour}` === `${month}-01 00`) return utcStamp(t);
  }
  return utcStamp(new Date(guess + 6 * 3600_000));
}

export function nextMonth(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
}

export function validMonth(v: string): boolean {
  return /^\d{4}-\d{2}$/.test(v);
}

export async function reportData(month: string) {
  // Houston midnight → UTC, because created_at / paid_at / started_at are stored in UTC.
  const start = houstonMonthStartUtc(month);
  const end = houstonMonthStartUtc(nextMonth(month));
  const items: Record<string, string> = Object.fromEntries((await q("SELECT id, name FROM items")).map((r) => [r.id, r.name]));

  const funnelMap = new Map<string, Funnel>();
  for (const r of await q(
    `SELECT location_id, screen, trigger_item_id, offer_item_id, action, COUNT(*) AS n FROM upsell_events
      WHERE created_at >= ? AND created_at < ? GROUP BY location_id, screen, trigger_item_id, offer_item_id, action`,
    [start, end],
  )) {
    const key = `${r.location_id}|${r.screen}|${r.trigger_item_id}|${r.offer_item_id}`;
    if (!funnelMap.has(key)) funnelMap.set(key, { location: r.location_id, screen: r.screen, service: r.trigger_item_id, offer: r.offer_item_id, view: 0, accept: 0, decline: 0 });
    const f = funnelMap.get(key)!;
    if (r.action === "view" || r.action === "accept" || r.action === "decline") f[r.action as "view" | "accept" | "decline"] = Number(r.n);
  }
  const funnel = [...funnelMap.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([, f]) => f);

  // Money from paid online bookings, by the month they were paid.
  const money: Record<string, Money> = {};
  for (const r of await q(
    `SELECT b.location_id, COUNT(DISTINCT b.id) AS bookings, SUM(b.subtotal_cents) AS booked, SUM(b.deposit_cents) AS deposits
       FROM bookings b WHERE b.paid_at >= ? AND b.paid_at < ? AND b.status IN ('confirmed','completed','no_show') GROUP BY b.location_id`,
    [start, end],
  )) {
    money[r.location_id] = { ...EMPTY_MONEY, bookings: Number(r.bookings), booked: Number(r.booked), deposits: Number(r.deposits) };
  }
  for (const r of await q(
    `SELECT b.location_id, i.source, COUNT(*) AS n, SUM(i.price_cents) AS value FROM booking_items i JOIN bookings b ON b.id = i.booking_id
      WHERE b.paid_at >= ? AND b.paid_at < ? AND b.status IN ('confirmed','completed','no_show') AND i.source IN ('upgrade','addon')
      GROUP BY b.location_id, i.source`,
    [start, end],
  )) {
    const m = (money[r.location_id] ??= { ...EMPTY_MONEY });
    if (r.source === "upgrade") { m.upgrades = Number(r.n); m.upgrade_value = Number(r.value); }
    else { m.addons = Number(r.n); m.addon_value = Number(r.value); }
  }
  return { start, end, items, funnel, money };
}

export async function membershipStats(locationId: string, start: string, end: string) {
  const act = (await q("SELECT COUNT(*) AS n, COALESCE(SUM(price_cents), 0) AS mrr FROM members WHERE location_id = ? AND status IN ('active', 'past_due')", [locationId]))[0];
  const joined = Number(await qv("SELECT COUNT(*) FROM members WHERE location_id = ? AND started_at >= ? AND started_at < ?", [locationId, start, end]));
  const gone = Number(await qv("SELECT COUNT(*) FROM members WHERE location_id = ? AND status = 'canceled' AND canceled_at >= ? AND canceled_at < ?", [locationId, start, end]));
  return { current: Number(act?.n ?? 0), mrr: Number(act?.mrr ?? 0), joined, gone };
}

/** PHP fputcsv(): quote a field only if it holds a comma, quote, space, tab or line break. */
function csvField(v: unknown): string {
  const s = String(v ?? "");
  return /[,"\s]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
const csvLine = (fields: unknown[]) => fields.map(csvField).join(",") + "\n";
/** PHP float → string for cents/100 (25 not 25.0; 25.5 not 25.50). */
const dollars = (cents: number) => String(cents / 100);

export async function reportCsv(month: string, locName: Record<string, string>): Promise<string> {
  const { items, funnel, money } = await reportData(month);
  let out = csvLine(["month", "location", "screen", "service", "offer", "views", "accepts", "declines", "accept_rate"]);
  for (const f of funnel) {
    out += csvLine([month, locName[f.location] ?? f.location, f.screen, items[f.service] ?? f.service, items[f.offer] ?? f.offer,
      f.view, f.accept, f.decline, f.view ? `${Math.round((f.accept / f.view) * 1000) / 10}%` : ""]);
  }
  out += "\n";
  out += csvLine(["month", "location", "paid_bookings", "booked_value", "deposits_collected", "upgrades", "upgraded_package_value", "addons_sold", "addon_value"]);
  for (const [loc, m] of Object.entries(money)) {
    out += csvLine([month, locName[loc] ?? loc, m.bookings, dollars(m.booked), dollars(m.deposits), m.upgrades, dollars(m.upgrade_value), m.addons, dollars(m.addon_value)]);
  }
  return out;
}
