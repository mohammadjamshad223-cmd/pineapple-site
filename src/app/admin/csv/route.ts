// Upsell report CSV. Staff reach it at the old address /admin/?p=report&month=YYYY-MM&csv=1 (rewritten here by src/middleware.ts).
import { cookies } from "next/headers";
import { adminFromToken } from "@/server/admin-auth";
import { q } from "@/server/db";
import { wallClock } from "@/server/time";
import { reportCsv, validMonth } from "../_lib/report";
import { SESSION_COOKIE } from "../_lib/session";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await adminFromToken((await cookies()).get(SESSION_COOKIE)?.value))) {
    return Response.redirect(new URL("/admin/?p=login", req.url), 303);
  }
  const m = new URL(req.url).searchParams.get("month") ?? "";
  const month = validMonth(m) ? m : wallClock().day.slice(0, 7);
  const locName = Object.fromEntries((await q("SELECT id, name FROM locations ORDER BY name")).map((l) => [l.id, l.name]));
  return new Response(await reportCsv(month, locName), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pineapple-upsells-${month}.csv"`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
