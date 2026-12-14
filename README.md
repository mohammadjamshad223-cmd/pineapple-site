# Pineapple Autospa — website

New public site for pineappleautospa.com (Next.js 15 + Tailwind 4), replacing the old site page for page.

## What's here
- **All 74 old URLs, unchanged** (trailing slashes kept), with their titles, descriptions and structured data (`src/content/pages.json`, extracted from the live site).
- **Prices come from the booking server** (`catalog.php`), refreshed every 10 minutes, so the marketing pages and checkout can't disagree. `src/data/catalog.snapshot.json` is the fallback.
- **Booking (`/book/`)** and **memberships (`/book/?type=membership`)** send exactly the same requests as the old site → Stripe Checkout → `/book/success/?ref=…` / `?member=…`. Cancelled payments come back to `/book/?cancelled=…`, release the held slot and restore the customer's details.
- Old site's booking code is kept, prettified, in `reference/legacy/` for the backend port.

## Booking server bridge (`src/app/api/booking/[endpoint]`)
The browser talks to `/api/booking/*.php`, which forwards to `BOOKING_UPSTREAM` (today: the PHP API on Hostinger).
- Read calls (prices, open times, upsells, confirmations) always pass through.
- Calls that hold a slot or start a payment are **blocked unless `BOOKING_ALLOW_WRITES=1`** — preview links can never take money.
- Later the PHP API gets rebuilt here on Vercel; the browser code doesn't change.

## Links that pre-fill booking
`/book/?location=shepherd|tidwell` · `&service=<package id>` (old `service=` links still work) · `&vehicle=sedan|suv|truck` · `/book/?type=membership&plan=suv`

## Run
```
npm install
cp .env.example .env.local
npm run dev
```

## Before launch (owner to confirm)
- [ ] Polish + Coating Special price: pages say **$399.99**, booking server charges **$499.99**.
- [ ] Trust claims carried over: "4.8 on Google". Old site also claimed "10K+ cars", "100% satisfaction", "1,000+ reviews", "Trust Index 9.8" — left out until confirmed.
- [ ] Paint correction isn't in the online booking catalog (call to book) — add it to the server if it should be bookable.
- [ ] The 10%-off popup was removed (it blocked the page on arrival). Code `PINEAPPLE10` may still be honored in the shop.
- [ ] Set `NEXT_PUBLIC_ANALYTICS` unset (on) and `BOOKING_ALLOW_WRITES=1` only on production.
- [ ] Test one real booking + one membership, then refund in Stripe.
