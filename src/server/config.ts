// Every secret comes from environment variables set in Vercel (never from files in the repo).
export function stripeSecret(locationId: string): string {
  const v = process.env[`STRIPE_SECRET_KEY_${locationId.toUpperCase()}`];
  if (!v) throw new Error(`No Stripe secret key for location ${locationId}`);
  return v;
}
export function stripeWebhookSecret(locationId: string): string {
  return /^[a-z]+$/.test(locationId) ? process.env[`STRIPE_WEBHOOK_SECRET_${locationId.toUpperCase()}`] ?? "" : "";
}
export function siteUrl(req?: Request): string {
  const env = process.env.SITE_URL;
  if (env) return env.replace(/\/+$/, "");
  if (req) return new URL(req.url).origin;
  return "https://www.pineappleautospa.com";
}
export const mailConfig = () => ({
  driver: process.env.MAIL_DRIVER ?? "smtp", // "log" = print instead of sending (local testing)
  host: process.env.SMTP_HOST ?? "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT ?? 465),
  user: process.env.SMTP_USER ?? "",
  password: process.env.SMTP_PASSWORD ?? "",
  from: process.env.MAIL_FROM ?? process.env.SMTP_USER ?? "",
  fromName: process.env.MAIL_FROM_NAME ?? "Pineapple Autospa",
  teamTo: process.env.MAIL_TEAM_TO ?? "",
});
export const metaConfig = () => ({
  pixelId: process.env.META_PIXEL_ID ?? "",
  token: process.env.META_CAPI_TOKEN ?? "",
  testEventCode: process.env.META_TEST_EVENT_CODE ?? "",
  graphVersion: process.env.META_GRAPH_VERSION ?? "v21.0",
});
