# Pineapple Autospa — website + booking server

The public site for pineappleautospa.com **and** its booking/payment server, in one Next.js 15 app for Vercel.
It replaces the old Hostinger setup (static site + PHP API in `public_html/api/` + PHP staff panel in `public_html/admin/`).

## What's here
- **All 74 old page URLs, unchanged** (trailing slashes kept), with their titles, descriptions and structured data (`src/content/pages.json`). Old redirects from Hostinger's `.htaccess` are in `next.config.ts`.
- **Booking server** — `src/app/api/[file]/route.ts` + `src/server/`. Same addresses as the PHP API (`/api/catalog.php`, `/api/checkout.php`, `/api/webhook.php?location=…`, …), same requests and responses, same Stripe calls. Each shop has **its own Stripe account** (keys per location).
- **Staff panel** at `/admin/` (same `?p=` pages as before; staff keep their logins).
- **Database**: Postgres, same tables and columns as the old MySQL (`db/schema.sql`). Prices on the marketing pages come from it (refreshed every 10 min; `src/data/catalog.snapshot.json` is the fallback when no database is configured).
- **Booking** (`/book/`) and **memberships** (`/book/?type=membership`) → Stripe Checkout → `/book/success/?ref=…` / `?member=…`. A cancelled payment returns to `/book/?cancelled=…`, frees the slot and restores the customer's details.

## Links that pre-fill booking
`/book/?location=shepherd|tidwell` · `&service=<package id>` · `&vehicle=sedan|suv|truck` · `/book/?type=membership&plan=suv`

## Run locally
```
npm install
cp .env.example .env.local        # fill in DATABASE_URL at least; MAIL_DRIVER=log prints emails
npm run db:setup                  # empty DATABASE_URL → creates the tables + starting prices; otherwise does nothing (also runs on every build)
npm run dev
npm test                          # booking/payment/membership tests (WIPES the database in DATABASE_URL — use a test one)
```

## Environment variables
See `.env.example`. Secrets live only in Vercel (Project → Settings → Environment Variables), never in the repo.
Use **Stripe test keys** on Preview deployments and live keys on Production only.

## Switch-over from Hostinger (in order)
1. Vercel project + Postgres (Neon) database; the first build creates the tables by itself; set all env vars (test keys first).
2. On a Preview deployment: book + join a membership with Stripe **test** cards; check emails and `/admin/`.
3. In each shop's Stripe account, note the webhook endpoint `https://www.pineappleautospa.com/api/webhook.php?location=<shop>` and its signing secret → `STRIPE_WEBHOOK_SECRET_<SHOP>`. The URL stays the same, so Stripe needs no change.
4. Switch-over day: turn online booking off in the old admin (Settings) and **wait 35 minutes** (the longest a Stripe checkout started on the old site stays open, so every payment in flight lands in the old database first). Then export the live database from Hostinger (phpMyAdmin → Export → SQL) and run
   `DATABASE_URL=… npx tsx scripts/import-mysql.ts backup.sql --dry-run` and, if it looks right, again without `--dry-run`.
5. Point the domain to Vercel: change only the `@` and `www` records at Hostinger DNS. **Leave the MX and TXT (Titan email) records alone.**
6. Make one real booking and one membership, refund them in Stripe. Keep Hostinger running a few days (Stripe retries webhooks for up to 3 days; anything paid during DNS propagation is caught by the old server — re-import or enter by hand).
7. Don't cancel the Hostinger plan without moving `sewersquadservices.com`, which lives on the same account.

## Before launch (owner to confirm)
- [ ] Polish + Coating Special price: pages say **$399.99**, booking server charges **$499.99**.
- [ ] Trust claims carried over: "4.8 on Google". Old site also claimed "10K+ cars", "100% satisfaction", "1,000+ reviews", "Trust Index 9.8" — left out until confirmed.
- [ ] Paint correction isn't in the online booking catalog (call to book) — add it to the catalog (`items` + `item_prices`) if it should be bookable.
- [ ] The 10%-off popup was removed (it blocked the page on arrival). Code `PINEAPPLE10` may still be honored in the shop.
- [ ] `NEXT_PUBLIC_ANALYTICS` unset (on) only on Production.
