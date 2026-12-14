// Catalog, upsell rules and cart pricing. The server always re-prices the cart;
// prices sent by the browser are never trusted.
import { fail } from "./http";
import { q, setting, type Exec, pool } from "./db";
import { bookingOpen, VEHICLE_SIZES } from "./shop";
import { membershipPlansPublic } from "./membership";

export type Item = {
  id: string; kind: string; category: string; name: string; description: string | null;
  exclusive_group: string | null; tier_rank: number | null; addable: boolean; duration_min: number; sort: number;
  prices: Record<string, number>; includes: string[];
};
export type Offer = { trigger_item_id: string; offer_item_id: string; kind: string; priority: number };
export type Catalog = { items: Map<string, Item>; offers: Offer[] };

export async function loadCatalog(db: Exec = pool()): Promise<Catalog> {
  const items = new Map<string, Item>();
  for (const r of await q("SELECT * FROM items WHERE active = 1 ORDER BY sort", [], db)) {
    items.set(r.id, {
      id: r.id, kind: r.kind, category: r.category, name: r.name, description: r.description,
      exclusive_group: r.exclusive_group, tier_rank: r.tier_rank === null ? null : Number(r.tier_rank),
      addable: Boolean(Number(r.addable)), duration_min: Number(r.duration_min), sort: Number(r.sort), prices: {}, includes: [],
    });
  }
  for (const p of await q("SELECT * FROM item_prices", [], db)) {
    const it = items.get(p.item_id);
    if (it) it.prices[p.vehicle_size] = Number(p.price_cents);
  }
  for (const i of await q("SELECT * FROM item_includes ORDER BY item_id, included_item_id", [], db)) items.get(i.item_id)?.includes.push(i.included_item_id);
  const offers = (await q("SELECT trigger_item_id, offer_item_id, kind, priority FROM upsell_offers ORDER BY priority, id", [], db)).map((o) => ({ ...o, priority: Number(o.priority) })) as Offer[];
  return { items, offers };
}

export function catalogPublic(cat: Catalog) {
  return [...cat.items.values()].map((i) => ({
    id: i.id, kind: i.kind, category: i.category, name: i.name, description: i.description,
    addable: i.addable, duration_min: i.duration_min, prices: i.prices, includes: i.includes,
  }));
}

export type CartLine = { item_id: string; name: string; kind: string; price_cents: number; source: string };
export type Cart = { vehicle_size: string; lines: CartLine[]; subtotal_cents: number; deposit_percent: number; deposit_cents: number; balance_cents: number; duration_min: number };

/**
 * Validate a cart and price it. packageId: the main service. extraIds: add-ons and addable packages on top.
 * upgradedFrom: set when the customer accepted the upgrade offer (for reporting only).
 */
export async function priceCart(cat: Catalog, vehicleSize: string, packageId: string, extraIds: unknown[], upgradedFrom: string | null = null, db: Exec = pool()): Promise<Cart> {
  if (!(VEHICLE_SIZES as readonly string[]).includes(vehicleSize)) fail(400, "Choose a vehicle size.");
  const pkg = cat.items.get(packageId);
  if (!pkg || pkg.kind !== "package") fail(400, "Choose a service.");

  const extras = [...new Set(extraIds.map(String))];
  const lines: [Item, string][] = [[pkg, upgradedFrom ? "upgrade" : "selected"]];
  const groups = new Set<string>(pkg.exclusive_group ? [pkg.exclusive_group] : []);
  const covered = new Set(pkg.includes);

  for (const id of extras) {
    const extra = cat.items.get(id);
    if (!extra || id === packageId) fail(400, "One of the add-ons is no longer available.");
    if (extra.kind === "package" && !extra.addable) fail(400, `${extra.name} can't be added as an extra.`);
    if (covered.has(id)) fail(400, `${extra.name} is already included in ${pkg.name}.`);
    const group = extra.exclusive_group;
    if (group && groups.has(group)) fail(400, `Only one ${extra.category} option per booking.`);
    if (group) groups.add(group);
    extra.includes.forEach((i) => covered.add(i));
    lines.push([extra, "addon"]);
  }

  let subtotal = 0;
  let duration = 0;
  const out: CartLine[] = [];
  for (const [item, source] of lines) {
    const price = item.prices[vehicleSize];
    if (price === undefined) fail(400, `${item.name} isn't available for this vehicle size.`);
    subtotal += price;
    duration += item.duration_min;
    out.push({ item_id: item.id, name: item.name, kind: item.kind, price_cents: price, source });
  }
  const percent = parseFloat(await setting("deposit_percent", "10", db)) || 0;
  const deposit = Math.round((subtotal * percent) / 100);
  return { vehicle_size: vehicleSize, lines: out, subtotal_cents: subtotal, deposit_percent: percent, deposit_cents: deposit, balance_cents: subtotal - deposit, duration_min: duration };
}

/**
 * Upsells for the current cart: at most one upgrade (next tier up) and a list of add-ons with the pairs
 * for this package featured first. Anything already in the cart, covered by the package, or clashing with
 * an exclusive group is left out.
 */
export function upsellsFor(cat: Catalog, vehicleSize: string, packageId: string, extraIds: string[]) {
  const { items, offers } = cat;
  const pkg = items.get(packageId);
  if (!pkg) fail(400, "Choose a service.");

  const inCart = new Set([packageId, ...extraIds]);
  const covered = new Set(pkg.includes);
  const groups = new Set<string>();
  for (const id of inCart) {
    const it = items.get(id);
    if (!it) continue;
    it.includes.forEach((i) => covered.add(i));
    if (it.exclusive_group) groups.add(it.exclusive_group);
  }
  const basePrice = pkg.prices[vehicleSize] ?? 0;

  let upgrade = null;
  for (const o of offers) {
    if (o.kind !== "upgrade" || o.trigger_item_id !== packageId) continue;
    const t = items.get(o.offer_item_id);
    if (!t || inCart.has(t.id) || t.prices[vehicleSize] === undefined) continue;
    upgrade = { item_id: t.id, name: t.name, description: t.description, price_cents: t.prices[vehicleSize], base_price_cents: basePrice, difference_cents: t.prices[vehicleSize] - basePrice };
    break;
  }

  const featured = new Map<string, number>();
  for (const o of offers) if (o.kind === "featured" && o.trigger_item_id === packageId) featured.set(o.offer_item_id, o.priority);

  let addons: { item_id: string; name: string; description: string | null; category: string; price_cents: number; featured: boolean; selected: boolean; _order?: number }[] = [];
  for (const it of items.values()) {
    const isExtra = it.kind === "addon" || (it.kind === "package" && it.addable);
    if (!isExtra || it.id === packageId || covered.has(it.id) || it.prices[vehicleSize] === undefined) continue;
    // In-cart extras stay listed (checked) so the customer can untick them; clashes are hidden.
    const selected = inCart.has(it.id);
    if (!selected && it.exclusive_group && groups.has(it.exclusive_group)) continue;
    addons.push({
      item_id: it.id, name: it.name, description: it.description, category: it.category, price_cents: it.prices[vehicleSize],
      featured: featured.has(it.id), selected, _order: featured.has(it.id) ? featured.get(it.id)! : 1000 + it.sort,
    });
  }
  addons.sort((a, b) => a._order! - b._order!);

  // One option per tiered group: the selected one if any, else the first after sorting.
  const byGroup = new Map<string, string>();
  for (const a of addons) {
    const g = items.get(a.item_id)!.exclusive_group;
    if (g && (!byGroup.has(g) || a.selected)) byGroup.set(g, a.item_id);
  }
  addons = addons.filter((a) => {
    const g = items.get(a.item_id)!.exclusive_group;
    return !g || byGroup.get(g) === a.item_id;
  });
  addons.forEach((a) => delete a._order);
  return { upgrade, addons };
}

/** Everything the booking pages need (GET /api/catalog.php). */
export async function catalogResponse(previewKey: unknown = null) {
  const cat = await loadCatalog();
  return {
    enabled: await bookingOpen(previewKey),
    deposit_percent: parseFloat(await setting("deposit_percent", "10")),
    balance_policy: await setting("balance_policy", ""),
    vehicle_sizes: VEHICLE_SIZES,
    locations: await q("SELECT id, name, address FROM locations WHERE active = 1 ORDER BY name"),
    items: catalogPublic(cat),
    memberships: await membershipPlansPublic(),
  };
}
