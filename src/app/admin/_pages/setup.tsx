import { siteUrl } from "@/server/config";
import { q, setting } from "@/server/db";
import { VEHICLE_SIZES } from "@/server/shop";
import { blackoutAddAction, blackoutDeleteAction, pricesAction, scheduleAction, settingsAction } from "../actions";
import { Submit } from "../_components/client";
import { card, check, input, label, numInput, td, th } from "../_components/styles";
import { H1, H2 } from "../_components/ui";
import { shortDay } from "../_lib/format";
import type { Loc } from "../page";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export async function SchedulePage({ locations, locName, today }: { locations: Loc[]; locName: Record<string, string>; today: string }) {
  const blackouts = await q("SELECT * FROM blackout_dates WHERE day >= ? ORDER BY day", [today]);
  const untilClose = (await setting("start_until_close", "0")) === "1";
  const hoursByLoc: Record<string, Record<number, { opens: string; closes: string }>> = {};
  for (const hr of await q("SELECT * FROM opening_hours")) (hoursByLoc[hr.location_id] ??= {})[Number(hr.weekday)] = hr as { opens: string; closes: string };

  return (
    <>
      <H1>Hours &amp; capacity</H1>
      <div className="grid gap-4 lg:grid-cols-2">
        {locations.map((l) => {
          const hours = hoursByLoc[l.id] ?? {};
          return (
            <form key={l.id} action={scheduleAction} className={card}>
              <input type="hidden" name="location" value={l.id} />
              <h2 className="mb-3 text-lg font-bold">{l.name}</h2>
              <div className="grid grid-cols-2 gap-3">
                <label className={label}>Cars at once (0 = no limit) <input type="number" name="capacity" min={0} defaultValue={l.capacity} className={input} /></label>
                <label className={label}>Start every (min) <input type="number" name="slot_minutes" min={5} step={5} defaultValue={l.slot_minutes} className={input} /></label>
                <label className={label}>Min notice (min) <input type="number" name="lead_minutes" min={0} step={15} defaultValue={l.lead_minutes} className={input} /></label>
                <label className={label}>Book ahead (days) <input type="number" name="horizon_days" min={1} defaultValue={l.horizon_days} className={input} /></label>
              </div>
              <div className="mt-4 divide-y divide-line">
                {DAYS.map((name, d) => {
                  const hr = hours[d];
                  return (
                    <div key={d} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <label className="flex min-w-32 items-center gap-2.5 font-semibold"><input type="checkbox" name={`open[${d}]`} defaultChecked={!!hr} className={check} /> {name}</label>
                      <span className="flex items-center gap-1.5">
                        <input type="time" name={`opens[${d}]`} defaultValue={hr?.opens ?? "08:30"} aria-label={`${name} opens`} className={`${numInput} w-32`} /> –
                        <input type="time" name={`closes[${d}]`} defaultValue={hr?.closes ?? "19:30"} aria-label={`${name} closes`} className={`${numInput} w-32`} />
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="my-3 text-[14px] text-muted">{untilClose ? "Start times run right up to closing time (Settings)." : "A job must finish by closing time (change in Settings)."} Unticked days are closed.</p>
              <Submit className="w-full sm:w-auto">Save {l.name}</Submit>
            </form>
          );
        })}
      </div>

      <H2>Closed dates (holidays, events)</H2>
      <form action={blackoutAddAction} className={`${card} grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap`}>
        <label className={label}>Date <input type="date" name="day" required min={today} className={input} /></label>
        <label className={label}>Location
          <select name="location" className={input}><option value="all">Both</option>{Object.entries(locName).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
        </label>
        <label className={`${label} col-span-2 sm:col-auto sm:min-w-48`}>Reason <input name="reason" placeholder="Optional" className={input} /></label>
        <Submit className="col-span-2 sm:col-auto">Close this day</Submit>
      </form>
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full border-collapse text-[14px]">
          <thead><tr><th className={th}>Date</th><th className={th}>Location</th><th className={th}>Reason</th><th className={th}></th></tr></thead>
          <tbody>
            {blackouts.map((bo) => (
              <tr key={bo.id}>
                <td className={`${td} whitespace-nowrap`}>{shortDay(bo.day)}</td>
                <td className={td}>{bo.location_id ? locName[bo.location_id] ?? bo.location_id : "Both"}</td>
                <td className={td}>{bo.reason}</td>
                <td className={`${td} text-right`}>
                  <form action={blackoutDeleteAction}><input type="hidden" name="id" value={bo.id} /><Submit variant="ghost">Reopen</Submit></form>
                </td>
              </tr>
            ))}
            {!blackouts.length && <tr><td colSpan={4} className={`${td} text-muted`}>No upcoming closed dates.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

export async function PricesPage() {
  const items = await q("SELECT * FROM items ORDER BY sort");
  const prices: Record<string, Record<string, number>> = {};
  for (const p of await q("SELECT * FROM item_prices")) (prices[p.item_id] ??= {})[p.vehicle_size] = Number(p.price_cents);
  const offers = await q(
    `SELECT o.kind, t.name AS trig, f.name AS offer FROM upsell_offers o JOIN items t ON t.id = o.trigger_item_id JOIN items f ON f.id = o.offer_item_id
      ORDER BY o.kind DESC, t.sort, o.priority`,
  );
  const SIZE_LABEL: Record<string, string> = { sedan: "Sedan $", suv: "SUV $", truck: "Truck $" };

  return (
    <>
      <H1>Services &amp; prices</H1>
      <form action={pricesAction} className={card}>
        <div className="-mx-4 overflow-x-auto px-4">
          <table className="w-full border-collapse text-[14px]">
            <thead>
              <tr><th className={th}>On</th><th className={th}>Service</th><th className={th}>Type</th><th className={th}>Duration (min)</th>
                {VEHICLE_SIZES.map((s) => <th key={s} className={th}>{SIZE_LABEL[s]}</th>)}</tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id}>
                  <td className={td}><input type="checkbox" name={`item[${i.id}][active]`} defaultChecked={!!Number(i.active)} aria-label={`${i.name} on`} className={check} /></td>
                  <td className={`${td} min-w-40 font-semibold`}>{i.name}</td>
                  <td className={`${td} whitespace-nowrap text-muted`}>{i.kind === "addon" ? "Add-on" : Number(i.addable) ? "Service / extra" : "Service"}</td>
                  <td className={td}><input type="number" name={`item[${i.id}][duration]`} min={5} step={5} defaultValue={Number(i.duration_min)} aria-label={`${i.name} duration`} className={numInput} /></td>
                  {VEHICLE_SIZES.map((s) => (
                    <td key={s} className={td}>
                      <input type="number" step="0.01" min={0} name={`item[${i.id}][${s}]`} aria-label={`${i.name} ${s} price`} className={numInput}
                        defaultValue={prices[i.id]?.[s] !== undefined ? (prices[i.id][s] / 100).toFixed(2) : ""} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="my-3 text-[14px] text-muted">Changes apply to new bookings only; existing bookings keep the price they were sold at.</p>
        <Submit className="w-full sm:w-auto">Save prices</Submit>
      </form>
      <H2>Upsell rules</H2>
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full border-collapse text-[14px]">
          <thead><tr><th className={th}>When the customer picks</th><th className={th}>Offer</th><th className={th}>Where</th></tr></thead>
          <tbody>
            {offers.map((o, n) => (
              <tr key={n}><td className={td}>{o.trig}</td><td className={td}>{o.offer}</td><td className={`${td} text-muted`}>{o.kind === "upgrade" ? "Upgrade screen (next tier)" : "Recommended extra"}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export async function SettingsPage() {
  const on = (await setting("booking_enabled", "0")) === "1";
  const previewKey = await setting("preview_key", "");
  const depositPercent = await setting("deposit_percent", "10");
  const holdMinutes = await setting("hold_minutes", "35");
  const untilClose = (await setting("start_until_close", "0")) === "1";
  const balancePolicy = await setting("balance_policy", "");
  return (
    <>
      <H1>Settings</H1>
      <form action={settingsAction} className={`${card} max-w-2xl`}>
        <label className="flex items-center gap-3 text-[16px]"><input type="checkbox" name="booking_enabled" defaultChecked={on} className={check} /> <b>Online booking with deposit is ON</b></label>
        <p className="mt-1 mb-4 text-[14px] text-muted">Untick to switch the website to the simple request form (team confirms by phone). Takes effect immediately — no rebuild.</p>
        <div className="grid grid-cols-2 gap-3 sm:flex">
          <label className={label}>Deposit % <input type="number" name="deposit_percent" min={0} max={100} step={0.5} defaultValue={depositPercent} className={input} /></label>
          <label className={label}>Hold slot while paying (min) <input type="number" name="hold_minutes" min={31} defaultValue={holdMinutes} className={input} /></label>
        </div>
        <label className="my-4 flex items-center gap-3"><input type="checkbox" name="start_until_close" defaultChecked={untilClose} className={check} /> Offer start times right up to closing time, whatever the service length</label>
        <label className={`${label} mb-4`}>Balance policy (shown at checkout and in emails)
          <textarea name="balance_policy" rows={2} defaultValue={balancePolicy} className={input} />
        </label>
        <Submit className="w-full sm:w-auto">Save settings</Submit>
      </form>
      {!on && previewKey !== "" && (
        <div className={`${card} max-w-2xl`}>
          <b>Private test link</b> (works while booking is off — don&apos;t share publicly):<br />
          <code className="break-all text-[13px]">{siteUrl()}/book/?preview={previewKey}</code>
        </div>
      )}
    </>
  );
}
