// Server-only: reads the price list straight from the booking database (never imported by browser code).
import snapshot from "@/data/catalog.snapshot.json";
import type { Catalog } from "@/lib/catalog";
import { catalogResponse } from "@/server/catalog";

/** Live price list from the booking database; falls back to the saved copy when there is no database (local preview builds). */
export async function getCatalog(): Promise<Catalog> {
  if (process.env.DATABASE_URL) {
    try {
      return (await catalogResponse()) as unknown as Catalog;
    } catch (e) {
      console.error("[catalog] database unavailable, using saved copy:", (e as Error).message);
    }
  }
  return snapshot as Catalog;
}
