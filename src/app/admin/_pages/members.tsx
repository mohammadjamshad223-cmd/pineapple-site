import Link from "next/link";
import { redirect } from "next/navigation";
import { q, q1 } from "@/server/db";
import { membershipPlansPublic, normalizePlate } from "@/server/membership";
import { money } from "@/server/time";
import { memberAction } from "../actions";
import { Submit } from "../_components/client";
import { btn, card, check, input, label, link, td, th } from "../_components/styles";
import { Back, Badge, H1, Warn } from "../_components/ui";
import { houstonDate, param } from "../_lib/format";
import type { Loc } from "../page";

type SP = Record<string, string | string[] | undefined>;
type MemberRow = {
  id: number; location_id: string; plan_name: string; price_cents: number; status: string; name: string; email: string; phone: string; plate: string;
  vehicle_info: string | null; stripe_subscription_id: string | null; current_period_end: string | null; cancel_at_period_end: number; started_at: string | null; canceled_at: string | null;
};

const STATUS_FILTERS: [string, string][] = [
  ["current", "Current (active + past due)"], ["active", "Active"], ["past_due", "Past due"], ["canceled", "Canceled"], ["pending", "Signup not finished"], ["all", "All"],
];

function MemberStatus({ m }: { m: MemberRow }) {
  return (
    <>
      <Badge status={m.status} />
      {m.cancel_at_period_end && m.status !== "canceled" && m.current_period_end ? <span className="ml-1 text-[13px] text-muted">ends {houstonDate(m.current_period_end, false)}</span> : null}
    </>
  );
}

export async function MembersPage({ sp, locations, locName }: { sp: SP; locations: Loc[]; locName: Record<string, string> }) {
  const search = param(sp, "q").trim();
  const status = param(sp, "status", "current");
  const loc = param(sp, "loc");
  const where = ["1 = 1"];
  const args: unknown[] = [];
  if (search !== "") {
    // Same matching as PHP: name / email / plate (normalised), and phone digits when 4+ digits were typed. ILIKE = MySQL's case-insensitive LIKE.
    const plate = normalizePlate(search);
    const digits = search.replace(/\D+/g, "");
    where.push("(m.name ILIKE ? OR m.email ILIKE ? OR m.plate ILIKE ?" + (digits.length >= 4 ? " OR REPLACE(REPLACE(REPLACE(REPLACE(m.phone, ' ', ''), '-', ''), '(', ''), ')', '') LIKE ?" : "") + ")");
    args.push(`%${search}%`, `%${search}%`, `%${plate || search}%`);
    if (digits.length >= 4) args.push(`%${digits}%`);
  }
  if (status === "current") where.push("m.status IN ('active', 'past_due')");
  else if (status !== "all") { where.push("m.status = ?"); args.push(status); }
  if (loc !== "") { where.push("m.location_id = ?"); args.push(loc); }
  const rows = await q<MemberRow>(`SELECT m.*, p.name AS plan_name FROM members m JOIN membership_plans p ON p.id = m.plan_id WHERE ${where.join(" AND ")} ORDER BY m.name LIMIT 500`, args);
  const { ready } = await membershipPlansPublic();
  const empty = search !== "" ? `No member matches “${search}”. Not a member, or check the spelling.` : "No members yet.";

  return (
    <>
      {!ready && <Warn>Online membership signup is not set up yet (Stripe prices missing). Customers see the request form.</Warn>}
      <H1>Members</H1>
      <form method="get" action="/admin/" className={`${card} grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap`}>
        <input type="hidden" name="p" value="members" />
        <label className={`${label} col-span-2 sm:min-w-56 sm:flex-1`}>Check a member
          <input name="q" defaultValue={search} placeholder="Plate, phone or name" autoFocus className={`${input} text-[17px]`} />
        </label>
        <label className={label}>Status
          <select name="status" defaultValue={status} className={input}>{STATUS_FILTERS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </label>
        <label className={label}>Home location
          <select name="loc" defaultValue={loc} className={input}><option value="">Both</option>{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
        </label>
        <button className={`${btn.primary} col-span-2 sm:col-span-1`}>Search</button>
      </form>

      <ul className="mb-4 overflow-hidden rounded-xl border border-line bg-white md:hidden">
        {rows.map((m) => (
          <li key={m.id} className="border-b border-line last:border-b-0">
            <Link href={`/admin/?p=member&id=${m.id}`} className="block px-4 py-3 active:bg-paper">
              <div className="flex items-center justify-between gap-2"><span className="text-[17px] font-extrabold tracking-wide">{m.plate}</span><span><MemberStatus m={m} /></span></div>
              <div className="font-semibold">{m.name}</div>
              <div className="text-[14px] text-muted">{m.plan_name} · {locName[m.location_id] ?? m.location_id} · paid through {houstonDate(m.current_period_end)}</div>
            </Link>
          </li>
        ))}
        {!rows.length && <li className="px-4 py-3 text-muted">{empty}</li>}
      </ul>

      <div className={`${card} hidden overflow-x-auto md:block`}>
        <table className="w-full border-collapse text-[14px]">
          <thead><tr>{["Member", "Plate", "Phone", "Plan", "Home location", "Status", "Paid through"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id} className="hover:bg-paper">
                <td className={td}><Link className={link} href={`/admin/?p=member&id=${m.id}`}>{m.name}</Link></td>
                <td className={`${td} font-bold`}>{m.plate}</td>
                <td className={td}><a className="text-muted" href={`tel:${m.phone}`}>{m.phone}</a></td>
                <td className={td}>{m.plan_name}</td>
                <td className={td}>{locName[m.location_id] ?? m.location_id}</td>
                <td className={td}><MemberStatus m={m} /></td>
                <td className={`${td} text-muted`}>{houstonDate(m.current_period_end)}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={7} className={`${td} text-muted`}>{empty}</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="text-[14px] text-muted">Active = covered. Past due = last payment failed (Stripe retries); ask them to update their card. Members can use both locations.</p>
    </>
  );
}

export async function MemberPage({ id, locName }: { id: number; locName: Record<string, string> }) {
  const m = id ? await q1<MemberRow>("SELECT m.*, p.name AS plan_name FROM members m JOIN membership_plans p ON p.id = m.plan_id WHERE m.id = ?", [id]) : null;
  if (!m) redirect("/admin/?p=members");
  const running = ["active", "past_due"].includes(m.status) && !!m.stripe_subscription_id;
  const row = "flex justify-between gap-4 border-b border-line py-2 last:border-b-0";

  return (
    <>
      <Back href="/admin/?p=members">Members</Back>
      <H1>{m.name} <MemberStatus m={m} /></H1>
      <div className="grid gap-4 md:grid-cols-2">
        <div className={card}>
          <p className="text-[22px] font-extrabold tracking-wide">{m.plate}{m.vehicle_info && <span className="text-[15px] font-normal tracking-normal text-muted"> · {m.vehicle_info}</span>}</p>
          <p className="mt-2">📞 <a className={link} href={`tel:${m.phone}`}>{m.phone}</a><br />✉️ <a className={`${link} break-all`} href={`mailto:${m.email}`}>{m.email}</a></p>
        </div>
        <div className={card}>
          <div className={row}><span>Plan</span><span className="text-right">{m.plan_name} — {money(m.price_cents)}/mo</span></div>
          <div className={row}><span>Home location (billed)</span><span className="text-right">{locName[m.location_id] ?? m.location_id}</span></div>
          <div className={row}><span>Member since</span><span className="text-right">{houstonDate(m.started_at)}</span></div>
          <div className={row}><span>Paid through</span><span className="text-right">{houstonDate(m.current_period_end)}</span></div>
          {m.canceled_at && <div className={row}><span>Ended</span><span className="text-right">{houstonDate(m.canceled_at)}</span></div>}
          {m.stripe_subscription_id && (
            <p className="mt-3 text-[13px] break-all text-muted">Stripe: <a className={link} target="_blank" rel="noopener" href={`https://dashboard.stripe.com/subscriptions/${m.stripe_subscription_id}`}>{m.stripe_subscription_id}</a></p>
          )}
        </div>
      </div>
      {running && (
        <div className={`${card} flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center`}>
          <form action={memberAction}>
            <input type="hidden" name="id" value={m.id} />
            {!m.cancel_at_period_end
              ? <><input type="hidden" name="action" value="member_cancel_end" /><Submit variant="ghost" className="w-full sm:w-auto">Cancel at end of paid month</Submit></>
              : <><input type="hidden" name="action" value="member_resume" /><Submit variant="ghost" className="w-full sm:w-auto">Undo cancellation</Submit></>}
          </form>
          <form action={memberAction} className="flex items-center gap-3">
            <input type="hidden" name="action" value="member_cancel_now" />
            <input type="hidden" name="id" value={m.id} />
            <label className="flex items-center gap-2"><input type="checkbox" required className={check} /> I&apos;m sure</label>
            <Submit variant="danger">Cancel now</Submit>
          </form>
          <span className="text-[14px] text-muted">“End of month” is the usual choice — they keep washing until the paid month runs out. No refunds are issued automatically.</span>
        </div>
      )}
    </>
  );
}
