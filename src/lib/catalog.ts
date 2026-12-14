import snapshot from "@/data/catalog.snapshot.json";

export type VehicleSize = "sedan" | "suv" | "truck";
export type CatalogItem = {
  id: string;
  kind: "package" | "addon";
  category: "wash" | "tint" | "ceramic" | "extra";
  name: string;
  description: string | null;
  addable: boolean;
  duration_min: number;
  prices: Record<VehicleSize, number>;
  includes: string[];
};
export type Catalog = {
  enabled: boolean;
  deposit_percent: number;
  balance_policy: string;
  vehicle_sizes: VehicleSize[];
  locations: { id: string; name: string; address: string }[];
  items: CatalogItem[];
  memberships: { ready: boolean; plans: { id: VehicleSize; name: string; note: string; price_cents: number }[] };
};

export const VEHICLE_LABELS: Record<VehicleSize, { short: string; long: string }> = {
  sedan: { short: "Sedan", long: "Sedan / Compact" },
  suv: { short: "Mid-size SUV", long: "Mid-size SUV" },
  truck: { short: "Truck / Large SUV", long: "Truck / Large SUV" },
};

export function money(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

export function durationLabel(min: number) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return `${h} hr${h === 1 ? "" : "s"}${m ? ` ${m} min` : ""}`;
}

/** Live price list from the booking server; falls back to the saved copy if it can't be reached at build time. */
export async function getCatalog(): Promise<Catalog> {
  const base = process.env.BOOKING_UPSTREAM ?? "https://www.pineappleautospa.com/api";
  try {
    const res = await fetch(`${base}/catalog.php`, { next: { revalidate: 600 } });
    if (res.ok) return (await res.json()) as Catalog;
  } catch {}
  return snapshot as Catalog;
}

/** What each wash package includes, written for customers (from the old site's package cards). */
export const PACKAGE_HIGHLIGHTS: Record<string, { tagline: string; points: string[]; image: string; badge?: string }> = {
  exterior: {
    tagline: "Quick exterior refresh with a clean hand wash and dry.",
    points: ["Hand wash & dry exterior", "Spot-free rinse", "Door jamb wipe-down", "Tire shine"],
    image: "/images/business/hand-wash-bmw-m3-houston.jpg",
  },
  starter: {
    tagline: "A practical inside-and-out clean for everyday maintenance.",
    points: ["Hand wash & dry exterior", "Exterior & interior windows", "Vacuum interior & tire dressing", "Dash, console & door wipe-down"],
    image: "/images/business/hand-drying-sedan-north-houston.jpg",
  },
  deluxe: {
    tagline: "Deep clean for drivers who want a noticeably better finish.",
    points: ["Hand wash & dry exterior", "Vacuum interior", "Deep wipe — dash, console, doors & seats", "Trim and interior dressing"],
    image: "/images/business/interior-detailing-civic-houston.jpg",
  },
  executive: {
    tagline: "Full premium interior and exterior detailing with added protection.",
    points: ["Interior + exterior full detail", "Rubber floor mats deep clean", "Wheel wash", "Sealant wax", "Leather protectant & conditioner"],
    image: "/images/business/corvette-g63-detailing-montrose-houston.jpg",
    badge: "Most popular",
  },
  detail_clean: {
    tagline: "Our deepest full-detail package for a major refresh.",
    points: ["Hand wash & dry exterior", "Sealant wax", "Complete interior detail", "Engine clean", "Clay bar treatment", "Headliner clean", "Interior shampoo & conditioning"],
    image: "/images/business/interior-detailing-g63-red-leather.jpg",
    badge: "Premium detail",
  },
};

/** Oversize vehicles pay a small surcharge (shown on the old site's package cards). */
export const OVERSIZE_NOTE = "Wreckers, duallys & Sprinters: +$4.99";
