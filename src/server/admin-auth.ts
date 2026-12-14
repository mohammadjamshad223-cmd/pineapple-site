// Staff admin panel login: same rules as the old PHP panel (legacy-export/admin/_admin.php).
// Pure server code (no Next.js imports) so the CLI and tests can use it too.
import bcrypt from "bcryptjs";
import { createHmac, timingSafeEqual } from "node:crypto";
import { q, q1, qv } from "./db";
import { nowUtc, utcStamp } from "./time";

export type AdminUser = { id: number; email: string; name: string };

/** Same window and threshold as the PHP panel: 8 failures from one IP in 15 minutes locks it out. */
export const LOGIN_WINDOW_MIN = 15;
export const LOGIN_MAX_FAILURES = 8;
/** Signed sessions stop working after this long even if the browser stays open (PHP's session GC did the same job). */
export const SESSION_MAX_AGE_S = 12 * 60 * 60;
export const BCRYPT_COST = 12;

/** Verify a password against a PHP password_hash() / bcryptjs hash. PHP writes `$2y$`; bcrypt treats it as `$2a$`/`$2b$`. */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (typeof hash !== "string" || !/^\$2[abxy]\$\d{2}\$/.test(hash)) return false;
  const normalized = hash.startsWith("$2y$") ? `$2a$${hash.slice(4)}` : hash;
  try {
    return await bcrypt.compare(password, normalized);
  } catch {
    return false;
  }
}

export const hashPassword = (password: string) => bcrypt.hash(password, BCRYPT_COST);

/** Secret for signing the session cookie. Fails closed in production; a fixed fallback only in dev/test. */
export function sessionSecret(): string | null {
  const s = process.env.ADMIN_SESSION_SECRET ?? "";
  if (s) return s;
  return process.env.NODE_ENV === "production" ? null : "dev-only-insecure-admin-secret";
}

function sign(secret: string, payload: string, passwordHash: string): string {
  // The password hash is part of what is signed, so resetting a password logs out existing sessions.
  return createHmac("sha256", secret).update(`${payload}|${passwordHash}`).digest("base64url");
}

export function makeSessionToken(secret: string, userId: number, passwordHash: string, now = Date.now()): string {
  const payload = `v1.${userId}.${Math.floor(now / 1000)}`;
  return `${payload}.${sign(secret, payload, passwordHash)}`;
}

/** The user id a token claims (unverified); call verifySessionToken with that user's hash to trust it. */
export function tokenUserId(token: string): number | null {
  const m = /^v1\.(\d{1,10})\.(\d{1,12})\.[A-Za-z0-9_-]{43}$/.exec(token);
  return m ? Number(m[1]) : null;
}

export function verifySessionToken(secret: string, token: string, passwordHash: string, now = Date.now()): boolean {
  const m = /^(v1\.(\d{1,10})\.(\d{1,12}))\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!m) return false;
  const issued = Number(m[3]);
  const age = now / 1000 - issued;
  if (age < -60 || age > SESSION_MAX_AGE_S) return false;
  const want = Buffer.from(sign(secret, m[1], passwordHash));
  const got = Buffer.from(m[4]);
  return want.length === got.length && timingSafeEqual(want, got);
}

/** The logged-in staff member for a session token, or null. Re-reads the user every request (deleted users are out at once). */
export async function adminFromToken(token: string | undefined | null): Promise<AdminUser | null> {
  const secret = sessionSecret();
  if (!secret || !token) return null;
  const id = tokenUserId(token);
  if (!id) return null;
  const u = await q1("SELECT id, email, name, password_hash FROM admin_users WHERE id = ?", [id]);
  if (!u || !verifySessionToken(secret, token, String(u.password_hash))) return null;
  return { id: Number(u.id), email: String(u.email), name: String(u.name) };
}

export type LoginResult = { ok: true; token: string; user: AdminUser } | { ok: false; error: string };

/** PHP admin_login(): rate limit per IP, then email + password. */
export async function adminLogin(email: string, password: string, ip: string, opts: { failDelayMs?: number } = {}): Promise<LoginResult> {
  const secret = sessionSecret();
  if (!secret) return { ok: false, error: "Admin login is not configured on this server (ADMIN_SESSION_SECRET is missing)." };

  const since = utcStamp(new Date(Date.now() - LOGIN_WINDOW_MIN * 60 * 1000));
  const fails = Number(await qv("SELECT COUNT(*) FROM login_failures WHERE ip = ? AND at > ?", [ip, since]));
  if (fails >= LOGIN_MAX_FAILURES) return { ok: false, error: "Too many attempts. Try again in 15 minutes." };

  const u = await q1("SELECT * FROM admin_users WHERE lower(email) = ?", [email.trim().toLowerCase()]);
  if (!u || !(await verifyPassword(password, String(u.password_hash)))) {
    await q("INSERT INTO login_failures (ip, at) VALUES (?, ?)", [ip, nowUtc()]);
    await new Promise((r) => setTimeout(r, opts.failDelayMs ?? 400));
    return { ok: false, error: "Wrong email or password." };
  }
  return { ok: true, token: makeSessionToken(secret, Number(u.id), String(u.password_hash)), user: { id: Number(u.id), email: String(u.email), name: String(u.name) } };
}
