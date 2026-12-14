// Slot finder. A location works on `capacity` cars at once; a booking occupies one of those bays
// from starts_at to ends_at. Pending bookings hold their bay until hold_expires_at so a customer
// who is paying keeps their slot.
import { q, qv, setting, type Exec, pool } from "./db";
import type { Location } from "./shop";
import { addDays, hhmm, minutesOf, nowUtc, validDay, wallClock, weekday } from "./time";

export async function occupiedRanges(locationId: string, day: string, db: Exec = pool()): Promise<[number, number][]> {
  const rows = await q(
    `SELECT starts_at, ends_at FROM bookings
      WHERE location_id = ? AND starts_at LIKE ?
        AND (status IN ('confirmed', 'completed') OR (status = 'pending' AND hold_expires_at > ?))`,
    [locationId, `${day}%`, nowUtc()],
    db,
  );
  return rows.map((r) => [minutesOf(String(r.starts_at).slice(11)), minutesOf(String(r.ends_at).slice(11))]);
}

/** Free start times ('HH:MM') on `day` for a job of `durationMin` minutes. */
export async function availableSlots(loc: Location, day: string, durationMin: number, db: Exec = pool(), now = new Date()): Promise<string[]> {
  if (!validDay(day) || durationMin <= 0) return [];
  const local = wallClock(loc.timezone, now);
  const today = local.day;
  const lastDay = addDays(today, Number(loc.horizon_days));
  if (day < today || day > lastDay) return [];

  if (await qv("SELECT 1 FROM blackout_dates WHERE day = ? AND (location_id IS NULL OR location_id = ?)", [day, loc.id], db)) return [];
  const hours = (await q("SELECT opens, closes FROM opening_hours WHERE location_id = ? AND weekday = ?", [loc.id, weekday(day)], db))[0];
  if (!hours) return [];

  const open = minutesOf(hours.opens);
  const close = minutesOf(hours.closes);
  const step = Math.max(5, Number(loc.slot_minutes));
  const capacity = Number(loc.capacity); // 0 = no limit per time slot
  // On: every start time up to and including closing, whatever the job length. Off: job must finish by closing.
  const lastStart = (await setting("start_until_close", "0", db)) === "1" ? close : close - durationMin;
  const earliest = day === today ? minutesOf(local.hhmm) + Number(loc.lead_minutes) : 0;
  const taken = await occupiedRanges(loc.id, day, db);

  const slots: string[] = [];
  for (let start = open; start <= lastStart; start += step) {
    if (start < earliest) continue;
    if (fits(taken, start, start + durationMin, capacity)) slots.push(hhmm(start));
  }
  return slots;
}

/** True if at no moment in [start, end) are `capacity` bays already busy. */
export function fits(taken: [number, number][], start: number, end: number, capacity: number): boolean {
  if (capacity <= 0) return true;
  const points = [start, ...taken.filter(([s]) => s > start && s < end).map(([s]) => s)];
  for (const t of points) {
    let busy = 0;
    for (const [s, e] of taken) if (s <= t && t < e) busy++;
    if (busy >= capacity) return false;
  }
  return true;
}
