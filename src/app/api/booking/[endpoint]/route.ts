// Temporary bridge to the existing booking server (PHP on Hostinger) while we rebuild.
// Read-only calls pass through so previews show real prices and real open times.
// Anything that would hold a slot, start a Stripe payment or write analytics is BLOCKED
// unless BOOKING_ALLOW_WRITES=1 — so a preview link can never take a real payment by accident.
import { NextRequest, NextResponse } from "next/server";

const UPSTREAM = process.env.BOOKING_UPSTREAM ?? "https://www.pineappleautospa.com/api";
const READ = new Set(["catalog.php", "upsells.php", "availability.php", "booking.php", "member.php"]);
const WRITE = new Set(["checkout.php", "membership-checkout.php", "release.php", "track.php"]);

export const dynamic = "force-dynamic";

async function forward(req: NextRequest, endpoint: string) {
  const url = new URL(`${UPSTREAM}/${endpoint}`);
  req.nextUrl.searchParams.forEach((v, k) => url.searchParams.set(k, v));
  const init: RequestInit = { method: req.method, headers: { "Content-Type": "application/json", "User-Agent": req.headers.get("user-agent") ?? "pineapple-site" } };
  if (req.method === "POST") init.body = await req.text();
  const res = await fetch(url, { ...init, cache: "no-store" });
  return new NextResponse(await res.text(), { status: res.status, headers: { "Content-Type": res.headers.get("content-type") ?? "application/json" } });
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ endpoint: string }> }) {
  const { endpoint } = await params;
  if (!READ.has(endpoint)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return forward(req, endpoint);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ endpoint: string }> }) {
  const { endpoint } = await params;
  if (!WRITE.has(endpoint)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (process.env.BOOKING_ALLOW_WRITES !== "1") {
    if (endpoint === "track.php") return NextResponse.json({ ok: true, preview: true });
    return NextResponse.json(
      { error: "Preview site: payments are switched off here, so nothing was charged. Book on the live site to pay a deposit." },
      { status: 503 },
    );
  }
  return forward(req, endpoint);
}
