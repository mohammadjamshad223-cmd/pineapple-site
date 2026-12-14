import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { fail } from "./http";
import { q1, setting, type Exec, pool } from "./db";

export const VEHICLE_SIZES = ["sedan", "suv", "truck"] as const;

export type Location = { id: string; name: string; address: string; timezone: string; capacity: number; slot_minutes: number; lead_minutes: number; horizon_days: number; active: number };

export async function locationOrFail(id: unknown, db: Exec = pool()): Promise<Location> {
  const loc = typeof id === "string" && id ? await q1<Location>("SELECT * FROM locations WHERE id = ? AND active = 1", [id], db) : null;
  if (!loc) fail(400, "Unknown location.");
  return loc;
}

/** Online booking is open to the public, or this request carries the private preview key (for testing while it's off). */
export async function bookingOpen(previewKey: unknown, db: Exec = pool()): Promise<boolean> {
  if ((await setting("booking_enabled", "0", db)) === "1") return true;
  const key = await setting("preview_key", "", db);
  if (key === "" || typeof previewKey !== "string") return false;
  const a = createHash("sha256").update(key).digest();
  const b = createHash("sha256").update(previewKey).digest();
  return timingSafeEqual(a, b);
}

export function randomId(bytes = 12): string {
  return randomBytes(bytes).toString("hex");
}

/** trim, collapse whitespace, cut to `max` characters (PHP clean_text). */
export function cleanText(v: unknown, max: number): string {
  const s = String(v ?? "").replace(/\s+/gu, " ").trim();
  return Array.from(s).slice(0, max).join("");
}

export function validEmail(e: string): boolean {
  return /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/.test(e) && !e.includes("..");
}

export const digits = (s: string) => s.replace(/\D+/g, "");

/** What the customer's browser tells us, for Meta Conversions API matching. */
export function trackingFrom(req: Request, body: Record<string, unknown>) {
  const cookies = Object.fromEntries((req.headers.get("cookie") ?? "").split(/;\s*/).filter(Boolean).map((c) => { const i = c.indexOf("="); return [c.slice(0, i), decodeURIComponent(c.slice(i + 1))]; }));
  return {
    ip: (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || null,
    ua: Array.from(req.headers.get("user-agent") ?? "").slice(0, 400).join(""),
    fbp: cookies._fbp ?? (body.fbp as string | undefined) ?? null,
    fbc: cookies._fbc ?? (body.fbc as string | undefined) ?? null,
    source_url: cleanText(body.source_url ?? "", 500),
  };
}
