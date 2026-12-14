import { money as usd } from "@/server/time";
import { btn, card, input, td, th } from "../_components/styles";
import { H2 } from "../_components/ui";
import { param } from "../_lib/format";
import { EMPTY_MONEY, membershipStats, reportData, validMonth } from "../_lib/report";

type SP = Record<string, string | string[] | undefined>;

function Stat({ value, children }: { value: React.ReactNode; children: React.ReactNode }) {
  return <div><b className="block text-[22px] font-extrabold">{value}</b><span className="text-[12px] text-muted">{children}</span></div>;
}

export async function ReportPage({ sp, locName, today }: { sp: SP; locName: Record<string, string>; today: string }) {
  const month = validMonth(param(sp, "month")) ? param(sp, "month") : today.slice(0, 7);
  const { start, end, items, funnel, money } = await reportData(month);
  const members = await Promise.all(Object.keys(locName).map(async (loc) => [loc, await membershipStats(loc, start, end)] as const));

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">Upsell report</h1>
        <form method="get" action="/admin/" className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="p" value="report" />
          <input type="month" name="month" defaultValue={month} aria-label="Month" className={`${input} w-auto`} />
          <button className={btn.ghost}>Show</button>
          {/* Same URL as the PHP panel; src/middleware.ts serves it from /admin/csv/. */}
          <a className={btn.primary} href={`/admin/?p=report&month=${month}&csv=1`}>Download CSV</a>
        </form>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {Object.entries(locName).map(([loc, name]) => {
          const m = money[loc] ?? EMPTY_MONEY;
          return (
            <div key={loc} className={card}>
              <h2 className="mb-3 text-lg font-bold">{name}</h2>
              <div className="grid grid-cols-2 gap-3">
                <Stat value={m.bookings}>paid online bookings</Stat>
                <Stat value={usd(m.booked)}>booked value</Stat>
                <Stat value={usd(m.deposits)}>deposits collected</Stat>
                <Stat value={m.upgrades}>upgrades ({usd(m.upgrade_value)} packages)</Stat>
                <Stat value={m.addons}>extras sold</Stat>
                <Stat value={usd(m.addon_value)}>extras revenue</Stat>
              </div>
            </div>
          );
        })}
      </div>
      <H2>Memberships</H2>
      <div className="grid gap-4 md:grid-cols-2">
        {members.map(([loc, s]) => (
          <div key={loc} className={card}>
            <h2 className="mb-3 text-lg font-bold">{locName[loc]} <span className="text-[14px] font-normal text-muted">(billed here)</span></h2>
            <div className="grid grid-cols-2 gap-3">
              <Stat value={s.current}>current members</Stat>
              <Stat value={usd(s.mrr)}>monthly recurring</Stat>
              <Stat value={s.joined}>joined this month</Stat>
              <Stat value={s.gone}>ended this month</Stat>
            </div>
          </div>
        ))}
      </div>
      <H2>Offers by service</H2>
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full border-collapse text-[14px]">
          <thead>
            <tr>{["Location", "Screen", "Customer picked", "Offered"].map((h) => <th key={h} className={th}>{h}</th>)}
              {["Views", "Accepted", "Declined", "Accept rate"].map((h) => <th key={h} className={`${th} text-right`}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {funnel.map((f) => (
              <tr key={`${f.location}|${f.screen}|${f.service}|${f.offer}`}>
                <td className={td}>{locName[f.location] ?? f.location}</td>
                <td className={`${td} text-muted`}>{f.screen === "upgrade" ? "Upgrade" : "Extras"}</td>
                <td className={td}>{items[f.service] ?? f.service}</td>
                <td className={td}>{items[f.offer] ?? f.offer}</td>
                <td className={`${td} text-right`}>{f.view}</td>
                <td className={`${td} text-right`}>{f.accept}</td>
                <td className={`${td} text-right`}>{f.decline}</td>
                <td className={`${td} text-right font-semibold text-gold-dark`}>{f.view ? `${Math.round((f.accept / f.view) * 100)}%` : "—"}</td>
              </tr>
            ))}
            {!funnel.length && <tr><td colSpan={8} className={`${td} text-muted`}>No upsell activity this month.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="text-[14px] text-muted">Views/accepts/declines also go to Meta as UpsellView / UpsellAccept / UpsellDecline (Pixel + Conversions API).</p>
    </>
  );
}
