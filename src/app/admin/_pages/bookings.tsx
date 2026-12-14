import Link from "next/link";
import { redirect } from "next/navigation";
import { loadCatalog } from "@/server/catalog";
import { q, q1, setting } from "@/server/db";
import { addDays, money, validDay } from "@/server/time";
import { manualBookingAction, statusAction } from "../actions";
import { Submit } from "../_components/client";
import { btn, card, check, input, label, link, td, th } from "../_components/styles";
import { Back, Badge, H1, H2, Warn } from "../_components/ui";
import { dayLabel, longWhen, param, timeLabel } from "../_lib/format";
import type { Loc } from "../page";

type SP = Record<string, string | string[] | undefined>;

const STATUS_FILTERS: [string, string][] = [
  ["booked", "Booked (paid / phone)"], ["confirmed", "Confirmed"], ["completed", "Completed"], ["no_show", "No-show"],
  ["cancelled", "Cancelled"], ["pending", "Pending payment"], ["expired", "Abandoned"], ["all", "All"],
];

type BookingRow = {
  id: number; public_id: string; location_id: string; status: string; starts_at: string; ends_at: string; vehicle_size: string; vehicle_info: string | null;
  customer_name: string; customer_email: string; customer_phone: string; notes: string | null; subtotal_cents: number; deposit_cents: number; balance_cents: number;
  stripe_payment_intent: string | null; flow_version: string;
};

export async function BookingsPage({ sp, locations, locName, today }: { sp: SP; locations: Loc[]; locName: Record<string, string>; today: string }) {
  const loc = param(sp, "loc");
  const status = param(sp, "status", "booked");
  const from = validDay(param(sp, "from")) ? param(sp, "from") : today;
  const to = validDay(param(sp, "to")) ? param(sp, "to") : addDays(today, 13);
  const search = param(sp, "q").trim();

  const where = ["b.starts_at >= ?", "b.starts_at <= ?"];
  const args: unknown[] = [`${from} 00:00`, `${to} 23:59`];
  if (loc !== "") { where.push("b.location_id = ?"); args.push(loc); }
  if (status === "booked") where.push("b.status IN ('confirmed', 'completed', 'no_show')");
  else if (status !== "all") { where.push("b.status = ?"); args.push(status); }
  if (search !== "") {
    // ILIKE: the old MySQL LIKE was case-insensitive.
    where.push("(b.customer_name ILIKE ? OR b.customer_phone ILIKE ? OR b.customer_email ILIKE ?)");
    args.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  const rows = await q<BookingRow>(`SELECT b.* FROM bookings b WHERE ${where.join(" AND ")} ORDER BY b.starts_at LIMIT 500`, args);
  const items: Record<number, string[]> = {};
  if (rows.length) {
    for (const it of await q("SELECT booking_id, name FROM booking_items WHERE booking_id = ANY(?::int[]) ORDER BY id", [rows.map((r) => r.id)])) {
      (items[it.booking_id] ??= []).push(it.name);
    }
  }
  const enabled = (await setting("booking_enabled", "0")) === "1";

  // Group by day, like the PHP table's day header rows.
  const days: [string, BookingRow[]][] = [];
  for (const b of rows) {
    const day = b.starts_at.slice(0, 10);
    if (days.at(-1)?.[0] !== day) days.push([day, []]);
    days.at(-1)![1].push(b);
  }

  return (
    <>
      {!enabled && <Warn>Online booking is OFF. Customers see the request form. <Link className={link} href="/admin/?p=settings">Turn on</Link></Warn>}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">Bookings</h1>
        <Link className={btn.primary} href="/admin/?p=new">+ Phone booking</Link>
      </div>
      <form method="get" action="/admin/" className={`${card} grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap`}>
        <input type="hidden" name="p" value="bookings" />
        <label className={label}>Location
          <select name="loc" defaultValue={loc} className={input}><option value="">Both</option>{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
        </label>
        <label className={label}>Status
          <select name="status" defaultValue={status} className={input}>{STATUS_FILTERS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </label>
        <label className={label}>From <input type="date" name="from" defaultValue={from} className={input} /></label>
        <label className={label}>To <input type="date" name="to" defaultValue={to} className={input} /></label>
        <label className={`${label} col-span-2 sm:min-w-56 sm:flex-1`}>Search <input name="q" defaultValue={search} placeholder="Name, phone, email" className={input} /></label>
        <button className={`${btn.primary} col-span-2 sm:col-span-1`}>Filter</button>
      </form>

      {/* Phones: one card per booking. */}
      <div className="md:hidden">
        {days.map(([day, list]) => (
          <section key={day} className="mb-4">
            <h2 className="mb-2 font-bold text-gold-dark">{dayLabel(day)}</h2>
            <ul className="overflow-hidden rounded-xl border border-line bg-white">
              {list.map((b) => (
                <li key={b.id} className="border-b border-line last:border-b-0">
                  <Link href={`/admin/?p=booking&id=${b.id}`} className="block px-4 py-3 active:bg-paper">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{timeLabel(b.starts_at)}<span className="font-normal text-muted"> – {timeLabel(b.ends_at)}</span></span>
                      <Badge status={b.status} />
                    </div>
                    <div className="mt-0.5 font-semibold">{b.customer_name} <span className="font-normal text-muted">· {locName[b.location_id] ?? b.location_id}</span></div>
                    <div className="text-[14px] text-ink-2">{(items[b.id] ?? []).join(", ")} <span className="text-muted">· {b.vehicle_size.toUpperCase()}</span></div>
                    <div className="mt-1 flex justify-between text-[14px]">
                      <span className="text-muted">{money(b.subtotal_cents)} · {b.deposit_cents ? `${money(b.deposit_cents)} paid` : "phone"}</span>
                      <span className="font-bold text-gold-dark">Collect {money(b.balance_cents)}</span>
                    </div>
                  </Link>
                  <a href={`tel:${b.customer_phone}`} className="block px-4 pb-3 text-[14px] text-muted">📞 {b.customer_phone}</a>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!rows.length && <p className={`${card} text-muted`}>No bookings match.</p>}
      </div>

      {/* Larger screens: the PHP table. */}
      <div className={`${card} hidden overflow-x-auto md:block`}>
        <table className="w-full border-collapse text-[14px]">
          <thead>
            <tr>{["When", "Location", "Customer", "Services"].map((h) => <th key={h} className={th}>{h}</th>)}
              {["Total", "Deposit", "Balance"].map((h) => <th key={h} className={`${th} text-right`}>{h}</th>)}<th className={th}>Status</th></tr>
          </thead>
          <tbody>
            {days.map(([day, list]) => [
              <tr key={day}><td colSpan={8} className="px-2.5 pt-4 pb-1 font-bold text-gold-dark">{dayLabel(day)}</td></tr>,
              ...list.map((b) => (
                <tr key={b.id} className="hover:bg-paper">
                  <td className={`${td} whitespace-nowrap`}><Link className={link} href={`/admin/?p=booking&id=${b.id}`}>{timeLabel(b.starts_at)}</Link><span className="text-muted"> – {timeLabel(b.ends_at)}</span></td>
                  <td className={td}>{locName[b.location_id] ?? b.location_id}</td>
                  <td className={td}>{b.customer_name}<br /><a className="text-muted" href={`tel:${b.customer_phone}`}>{b.customer_phone}</a></td>
                  <td className={td}>{(items[b.id] ?? []).join(", ")} <span className="text-muted">· {b.vehicle_size.toUpperCase()}</span></td>
                  <td className={`${td} text-right`}>{money(b.subtotal_cents)}</td>
                  <td className={`${td} text-right`}>{b.deposit_cents ? money(b.deposit_cents) : <span className="text-muted">phone</span>}</td>
                  <td className={`${td} text-right font-semibold text-gold-dark`}>{money(b.balance_cents)}</td>
                  <td className={td}><Badge status={b.status} /></td>
                </tr>
              )),
            ])}
            {!rows.length && <tr><td colSpan={8} className={`${td} text-muted`}>No bookings match.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

export async function BookingPage({ id, locName }: { id: number; locName: Record<string, string> }) {
  const b = id ? await q1<BookingRow>("SELECT * FROM bookings WHERE id = ?", [id]) : null;
  if (!b) redirect("/admin/?p=bookings");
  const items = await q("SELECT * FROM booking_items WHERE booking_id = ? ORDER BY id", [id]);
  const statuses = ["confirmed", "completed", "no_show", "cancelled"];
  const row = "flex justify-between gap-4 border-b border-line py-2 last:border-b-0";

  return (
    <>
      <Back href="/admin/?p=bookings">Bookings</Back>
      <H1>{b.customer_name} <Badge status={b.status} /></H1>
      <div className="grid gap-4 md:grid-cols-2">
        <div className={card}>
          <p className="font-bold text-gold-dark">{longWhen(b.starts_at)} – {timeLabel(b.ends_at)}</p>
          <p className="mt-2">{locName[b.location_id] ?? b.location_id}</p>
          <p className="mt-2">📞 <a className={link} href={`tel:${b.customer_phone}`}>{b.customer_phone}</a>
            {b.customer_email && <><br />✉️ <a className={link} href={`mailto:${b.customer_email}`}>{b.customer_email}</a></>}</p>
          <p className="mt-2">🚗 {b.vehicle_size.toUpperCase()}{b.vehicle_info ? ` — ${b.vehicle_info}` : ""}</p>
          {b.notes && <p className="mt-2 text-muted">“{b.notes}”</p>}
        </div>
        <div className={card}>
          {items.map((it) => (
            <div key={it.id} className={row}>
              <span>{it.name} {it.source !== "selected" && <span className="ml-1 rounded-full border border-gold/40 px-2 text-[12px] font-semibold text-gold-dark">{it.source}</span>}</span>
              <span>{money(it.price_cents)}</span>
            </div>
          ))}
          <div className={`${row} font-bold`}><span>Total</span><span>{money(b.subtotal_cents)}</span></div>
          <div className={row}><span>Deposit paid</span><span>{money(b.deposit_cents)}</span></div>
          <div className={`${row} font-bold text-gold-dark`}><span>Collect at appointment</span><span>{money(b.balance_cents)}</span></div>
          {b.stripe_payment_intent && (
            <p className="mt-3 text-[13px] break-all text-muted">Stripe payment: <a className={link} target="_blank" rel="noopener" href={`https://dashboard.stripe.com/payments/${b.stripe_payment_intent}`}>{b.stripe_payment_intent}</a></p>
          )}
          <p className="mt-2 text-[13px] text-muted">Ref {b.public_id} · {b.flow_version === "manual" ? "phone booking" : "online"}</p>
        </div>
      </div>
      <form action={statusAction} className={`${card} flex flex-wrap items-end gap-3`}>
        <input type="hidden" name="id" value={b.id} />
        <label className={label}>Change status
          <select name="status" defaultValue={statuses.includes(b.status) ? b.status : undefined} className={input}>
            {statuses.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, "-")}</option>)}
          </select>
        </label>
        <Submit>Save</Submit>
        <span className="text-[14px] text-muted">Cancelling frees the slot. Refunds are done in the Stripe dashboard.</span>
      </form>
    </>
  );
}

export async function NewBookingPage({ locations }: { locations: Loc[] }) {
  const items = [...(await loadCatalog()).items.values()];
  return (
    <>
      <Back href="/admin/?p=bookings">Bookings</Back>
      <H1>Add phone / walk-in booking</H1>
      <p className="mb-4 text-muted">No deposit is taken. The time is blocked online so it can&apos;t be double-booked.</p>
      <form action={manualBookingAction} className={card}>
        <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end">
          <label className={`${label} col-span-2 sm:col-auto`}>Location
            <select name="location" required className={input}>{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
          </label>
          <label className={label}>Date <input type="date" name="date" required className={input} /></label>
          <label className={label}>Start time <input type="time" name="time" step={300} required className={input} /></label>
          <label className={label}>Vehicle
            <select name="vehicle_size" className={input}><option value="sedan">Sedan</option><option value="suv">SUV</option><option value="truck">Truck</option></select>
          </label>
          <label className={label}>Service
            <select name="package_id" className={input}>{items.filter((i) => i.kind === "package").map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select>
          </label>
        </div>
        <H2>Extras</H2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {items.filter((i) => i.kind === "addon" || i.addable).map((i) => (
            <label key={i.id} className="flex items-center gap-2.5 rounded-lg border border-line px-3 py-2.5"><input type="checkbox" name={`extras[${i.id}]`} className={check} /> {i.name}</label>
          ))}
        </div>
        <H2>Customer</H2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={label}>Name <input name="name" required className={input} /></label>
          <label className={label}>Phone <input name="phone" type="tel" required className={input} /></label>
          <label className={label}>Email <input name="email" type="email" className={input} /></label>
          <label className={label}>Vehicle details <input name="vehicle_info" placeholder="Make, model, color" className={input} /></label>
          <label className={`${label} sm:col-span-2`}>Notes <input name="notes" className={input} /></label>
        </div>
        <p className="my-4"><label className="flex items-center gap-2.5 text-muted"><input type="checkbox" name="override" className={check} /> Book anyway if that time is full</label></p>
        <Submit className="w-full sm:w-auto">Add booking</Submit>
      </form>
    </>
  );
}
