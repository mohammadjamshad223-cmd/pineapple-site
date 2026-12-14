// Minimal Stripe client over the REST API, same calls as the old PHP server.
// Each location has its own Stripe account, so every call takes that location's secret key.
import { createHmac, timingSafeEqual } from "node:crypto";

type Params = Record<string, unknown>;

/** PHP http_build_query: nested keys as a[b][0][c]; null/undefined skipped; booleans as 1/0. */
export function formEncode(params: Params): string {
  const out: string[] = [];
  const walk = (v: unknown, key: string) => {
    if (v === null || v === undefined) return;
    if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${key}[${i}]`));
    else if (typeof v === "object") for (const [k, x] of Object.entries(v as Params)) walk(x, `${key}[${k}]`);
    else out.push(`${encodeURIComponent(key)}=${encodeURIComponent(typeof v === "boolean" ? (v ? "1" : "0") : String(v))}`);
  };
  for (const [k, v] of Object.entries(params)) walk(v, k);
  return out.join("&");
}

export async function stripeCall<T = Record<string, any>>(secretKey: string, method: string, path: string, params: Params = {}, idempotencyKey?: string): Promise<T> {
  const headers: Record<string, string> = { Authorization: `Bearer ${secretKey}`, "Stripe-Version": "2024-06-20" };
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
  let url = `https://api.stripe.com/v1/${path.replace(/^\/+/, "")}`;
  let body: string | undefined;
  if (method === "GET") {
    const qs = formEncode(params);
    if (qs) url += `?${qs}`;
  } else {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    body = formEncode(params);
  }
  const res = await fetch(url, { method, headers, body, signal: AbortSignal.timeout(20_000), cache: "no-store" });
  const text = await res.text();
  let data: any = {};
  try {
    data = JSON.parse(text);
  } catch {}
  if (res.status >= 400) throw new Error(`Stripe ${method} ${path}: ${data?.error?.message ?? `HTTP ${res.status}`}`);
  return data as T;
}

/** Verify a webhook payload against the Stripe-Signature header. Returns the event, or null if the signature is wrong or too old. */
export function verifyWebhook(payload: string, header: string, secret: string, toleranceSec = 300, now = Math.floor(Date.now() / 1000)): any | null {
  let timestamp = 0;
  const sigs: string[] = [];
  for (const part of header.split(",")) {
    const [k, v = ""] = part.trim().split(/=(.*)/s, 2);
    if (k === "t") timestamp = parseInt(v, 10) || 0;
    if (k === "v1") sigs.push(v);
  }
  if (!timestamp || !sigs.length || Math.abs(now - timestamp) > toleranceSec) return null;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex"));
  for (const s of sigs) {
    const got = Buffer.from(s);
    if (got.length === expected.length && timingSafeEqual(got, expected)) {
      try {
        const ev = JSON.parse(payload);
        return ev && typeof ev === "object" ? ev : null;
      } catch {
        return null;
      }
    }
  }
  return null;
}
