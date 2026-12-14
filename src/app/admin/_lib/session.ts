// Cookie side of the admin login: the signed session cookie and one-shot flash messages.
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { adminFromToken, type AdminUser } from "@/server/admin-auth";

export const SESSION_COOKIE = "pa_admin";
export const FLASH_COOKIE = "pa_admin_flash";
const COOKIE_PATH = "/admin";
const secure = process.env.NODE_ENV === "production";

export async function currentAdmin(): Promise<AdminUser | null> {
  return adminFromToken((await cookies()).get(SESSION_COOKIE)?.value);
}

/** Every page and every Server Action calls this: no session, no access. */
export async function requireAdmin(): Promise<AdminUser> {
  const user = await currentAdmin();
  if (!user) redirect("/admin/?p=login");
  return user;
}

/** Browser-session cookie (no Max-Age), like PHP's session cookie with lifetime 0. */
export async function setSession(token: string) {
  (await cookies()).set(SESSION_COOKIE, token, { path: COOKIE_PATH, httpOnly: true, secure, sameSite: "lax" });
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
}

export type Flash = { m: string; k: "ok" | "warn" };

/** PHP flash(): shown once on the next page. Readable by the page script so it can clear itself after showing. */
export async function flash(message: string, kind: Flash["k"] = "ok") {
  (await cookies()).set(FLASH_COOKIE, JSON.stringify({ m: message, k: kind }), { path: COOKIE_PATH, secure, sameSite: "lax", maxAge: 120 });
}

export async function readFlash(): Promise<Flash | null> {
  const raw = (await cookies()).get(FLASH_COOKIE)?.value;
  if (!raw) return null;
  try {
    const f = JSON.parse(raw);
    return typeof f?.m === "string" ? { m: f.m, k: f.k === "warn" ? "warn" : "ok" } : null;
  } catch {
    return null;
  }
}
