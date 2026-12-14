import { NextResponse } from "next/server";

export class HttpError extends Error {
  constructor(public status: number, message: string, public extra: Record<string, unknown> = {}) {
    super(message);
  }
}
export function fail(status: number, message: string, extra: Record<string, unknown> = {}): never {
  throw new HttpError(status, message, extra);
}
export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}
export function logError(message: string) {
  console.error(`[booking] ${message}`);
}
/** Wrap an endpoint: JSON errors, and no stack traces leaking to customers. */
export async function run(handler: () => Promise<Response>): Promise<Response> {
  try {
    return await handler();
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message, ...e.extra }, e.status);
    logError(e instanceof Error ? `${e.name}: ${e.message}\n${e.stack}` : String(e));
    return json({ error: "Something went wrong. Please try again or call us." }, 500);
  }
}
export async function jsonIn(req: Request): Promise<Record<string, unknown>> {
  let data: unknown;
  try {
    data = JSON.parse(await req.text());
  } catch {
    fail(400, "Invalid JSON body.");
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) fail(400, "Invalid JSON body.");
  return data as Record<string, unknown>;
}
