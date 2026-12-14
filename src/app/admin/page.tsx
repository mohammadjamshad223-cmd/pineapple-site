// Staff admin panel, same address and ?p= routing as the old PHP panel:
// /admin/?p=bookings|booking&id=|new|schedule|prices|report|settings|members|member&id=|login|logout
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { q } from "@/server/db";
import { wallClock } from "@/server/time";
import { LoginForm } from "./_components/client";
import { Shell } from "./_components/ui";
import { param } from "./_lib/format";
import { currentAdmin, readFlash } from "./_lib/session";
import { BookingPage, BookingsPage, NewBookingPage } from "./_pages/bookings";
import { MemberPage, MembersPage } from "./_pages/members";
import { PricesPage, SchedulePage, SettingsPage } from "./_pages/setup";
import { ReportPage } from "./_pages/report";

export const dynamic = "force-dynamic";

const TITLES: Record<string, string> = {
  bookings: "Bookings", booking: "Booking", new: "Phone booking", members: "Members", member: "Member",
  schedule: "Hours & capacity", prices: "Services & prices", report: "Upsell report", settings: "Settings", login: "Log in",
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const p = param(await searchParams, "p", "bookings");
  return { title: `${TITLES[p] ?? "Bookings"} · Pineapple Admin` };
}

export type Loc = { id: string; name: string; capacity: number; slot_minutes: number; lead_minutes: number; horizon_days: number };

export default async function AdminPage({ searchParams }: Props) {
  const sp = await searchParams;
  const page = param(sp, "p", "bookings");
  // ?p=logout is handled in src/middleware.ts (it has to clear the cookie before any page renders).
  const user = await currentAdmin();

  if (!user) {
    if (page !== "login") redirect("/admin/?p=login");
    return <LoginForm />;
  }
  if (page === "login" || page === "logout") redirect("/admin/?p=bookings");

  const locations = await q<Loc>("SELECT * FROM locations ORDER BY name");
  const locName: Record<string, string> = Object.fromEntries(locations.map((l) => [l.id, l.name]));
  const today = wallClock().day;
  const id = parseInt(param(sp, "id"), 10) || 0;

  let body: React.ReactNode;
  let nav = page;
  switch (page) {
    case "booking": body = await BookingPage({ id, locName }); nav = "bookings"; break;
    case "new": body = await NewBookingPage({ locations }); nav = "bookings"; break;
    case "members": body = await MembersPage({ sp, locations, locName }); break;
    case "member": body = await MemberPage({ id, locName }); nav = "members"; break;
    case "schedule": body = await SchedulePage({ locations, locName, today }); break;
    case "prices": body = await PricesPage(); break;
    case "report": body = await ReportPage({ sp, locName, today }); break;
    case "settings": body = await SettingsPage(); break;
    default: body = await BookingsPage({ sp, locations, locName, today }); nav = "bookings";
  }

  return <Shell user={user} page={nav} flash={await readFlash()}>{body}</Shell>;
}
