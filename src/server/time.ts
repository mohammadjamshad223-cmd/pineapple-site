// Times work exactly as on the old server: stored UTC stamps are 'YYYY-MM-DD HH:MM:SS';
// appointments are Houston wall time 'YYYY-MM-DD HH:MM'.
export const SHOP_TZ = "America/Chicago";

export function utcStamp(d = new Date()): string {
  return d.toISOString().slice(0, 19).replace("T", " ");
}
export const nowUtc = () => utcStamp();
export const utcIn = (seconds: number) => utcStamp(new Date(Date.now() + seconds * 1000));
export function utcFromTs(ts: unknown): string | null {
  const n = typeof ts === "number" ? ts : typeof ts === "string" && /^\d+$/.test(ts) ? Number(ts) : 0;
  return n > 0 ? utcStamp(new Date(n * 1000)) : null;
}

/** Local date and time in a time zone. */
export function wallClock(tz = SHOP_TZ, d = new Date()): { day: string; hhmm: string } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hhmm: `${parts.hour}:${parts.minute}` };
}

export function validDay(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const d = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === day;
}
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
/** 0 = Sunday … 6 = Saturday */
export const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();

export function minutesOf(hhmm: string): number {
  const [h, m] = hhmm.split(":").map((x) => parseInt(x, 10) || 0);
  return h * 60 + m;
}
export const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function parts(wall: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(wall);
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  return { y, mo, d, h, mi, wd: weekday(`${m[1]}-${m[2]}-${m[3]}`) };
}
const ampm = (h: number, mi: number) => `${h % 12 || 12}:${String(mi).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;

/** "Saturday, December 20, 2026 at 9:30 AM" */
export function appointmentLabel(startsAt: string): string {
  const p = parts(startsAt);
  return p ? `${DAYS[p.wd]}, ${MONTHS[p.mo - 1]} ${p.d}, ${p.y} at ${ampm(p.h, p.mi)}` : startsAt;
}
/** "Sat Dec 20, 9:30 AM" */
export function shortLabel(wall: string): string {
  const p = parts(wall);
  return p ? `${DAYS[p.wd].slice(0, 3)} ${MONTHS[p.mo - 1].slice(0, 3)} ${p.d}, ${ampm(p.h, p.mi)}` : wall;
}

export function money(cents: number): string {
  return "$" + (cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
