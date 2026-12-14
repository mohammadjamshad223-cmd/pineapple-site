// Date labels matching the PHP panel's DateTimeImmutable::format() output.
import { SHOP_TZ } from "@/server/time";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function wallParts(s: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/.exec(s);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return { y, mo, d, h: Number(m[4] ?? 0), mi: Number(m[5] ?? 0), wd: new Date(Date.UTC(y, mo - 1, d)).getUTCDay() };
}

/** 'g:i A' → "9:30 AM" */
export function timeLabel(wall: string): string {
  const p = wallParts(wall);
  return p ? `${p.h % 12 || 12}:${String(p.mi).padStart(2, "0")} ${p.h < 12 ? "AM" : "PM"}` : wall;
}
/** 'l, M j' → "Monday, Dec 14" */
export function dayLabel(day: string): string {
  const p = wallParts(day);
  return p ? `${DAYS[p.wd]}, ${MONTHS[p.mo - 1].slice(0, 3)} ${p.d}` : day;
}
/** 'l, F j, Y · g:i A' → "Monday, December 14, 2026 · 9:30 AM" */
export function longWhen(wall: string): string {
  const p = wallParts(wall);
  return p ? `${DAYS[p.wd]}, ${MONTHS[p.mo - 1]} ${p.d}, ${p.y} · ${timeLabel(wall)}` : wall;
}
/** 'D, M j, Y' → "Mon, Dec 14, 2026" */
export function shortDay(day: string): string {
  const p = wallParts(day);
  return p ? `${DAYS[p.wd].slice(0, 3)}, ${MONTHS[p.mo - 1].slice(0, 3)} ${p.d}, ${p.y}` : day;
}

/** A stored UTC stamp shown as a Houston date: 'M j' or 'M j, Y'. */
export function houstonDate(utc: string | null | undefined, withYear = true): string {
  if (!utc) return "—";
  const d = new Date(`${String(utc).replace(" ", "T")}Z`);
  if (Number.isNaN(d.getTime())) return String(utc);
  return new Intl.DateTimeFormat("en-US", { timeZone: SHOP_TZ, month: "short", day: "numeric", ...(withYear ? { year: "numeric" } : {}) }).format(d);
}

export const statusText = (s: string) => s.replace(/_/g, " ");

/** Request parameter as a single string (PHP (string)$_GET[...]). */
export function param(sp: Record<string, string | string[] | undefined>, key: string, def = ""): string {
  const v = sp[key];
  return typeof v === "string" ? v : Array.isArray(v) ? String(v[0] ?? def) : def;
}

/** PHP (int) cast: leading integer, else 0. */
export function int(v: unknown): number {
  const n = parseInt(String(v ?? "").trim(), 10);
  return Number.isFinite(n) ? n : 0;
}
/** PHP (float) cast. */
export function float(v: unknown): number {
  const n = parseFloat(String(v ?? "").trim());
  return Number.isFinite(n) ? n : 0;
}
