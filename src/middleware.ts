// Admin panel (/admin/): headers the old PHP panel sent, ?p=logout, and the old CSV download address.
import { NextResponse, type NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const url = req.nextUrl;
  const p = url.searchParams.get("p");
  let res: NextResponse;

  if (p === "logout") {
    res = NextResponse.redirect(new URL("/admin/?p=login", req.url), 303);
    res.cookies.set("pa_admin", "", { path: "/admin", maxAge: 0, httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" });
    res.cookies.set("pa_admin_flash", "", { path: "/admin", maxAge: 0 });
  } else if (p === "report" && url.searchParams.get("csv") && req.method === "GET" && /^\/admin\/?$/.test(url.pathname)) {
    const to = new URL("/admin/csv/", req.url);
    const month = url.searchParams.get("month");
    if (month) to.searchParams.set("month", month);
    res = NextResponse.rewrite(to);
  } else {
    res = NextResponse.next();
  }

  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("Referrer-Policy", "same-origin");
  return res;
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
