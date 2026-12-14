"use client";
// Stripe sends customers here after paying: /book/success/?ref=… (booking) or ?member=… (membership).
// We poll the booking server until Stripe's webhook has marked it paid, then fire the purchase conversions
// exactly once (same event IDs as the old site, so Meta/Google de-duplicate with server-side events).
import Link from "next/link";
import { useEffect, useState } from "react";
import { Calendar, Check, Pin } from "@/components/icons";
import { api, storage, type BookingStatus, type MemberStatus } from "@/lib/booking-api";
import { money } from "@/lib/catalog";
import { ANALYTICS, PHONE } from "@/lib/site";

type State = "loading" | "confirmed" | "pending" | "missing";

export function Confirmation() {
  const [state, setState] = useState<State>("loading");
  const [booking, setBooking] = useState<BookingStatus | null>(null);
  const [member, setMember] = useState<MemberStatus | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const ref = q.get("ref");
    const mref = q.get("member");
    if (!ref && !mref) return setState("missing");
    let tries = 0;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        if (ref) {
          const b = await api.booking(ref);
          setBooking(b);
          if (b.status === "confirmed" || b.status === "completed") {
            storage.remove("pineapple_booking_draft");
            const key = `pineapple_purchase_${b.ref}`;
            if (!storage.get(key)) {
              storage.set(key, "1");
              window.fbq?.("track", "Purchase", { value: b.subtotal_cents / 100, currency: "USD", content_ids: b.items.map((i) => i.item_id), content_type: "product" }, { eventID: `booking-${b.ref}` });
              window.gtag?.("event", "conversion", { send_to: ANALYTICS.purchaseConversion, value: b.subtotal_cents / 100, currency: "USD", transaction_id: String(b.ref) });
            }
            return setState("confirmed");
          }
        } else if (mref) {
          const m = await api.member(mref);
          setMember(m);
          if (m.status === "active" || m.status === "past_due") {
            const key = `pineapple_subscribe_${m.ref}`;
            if (!storage.get(key)) {
              storage.set(key, "1");
              window.fbq?.("track", "Subscribe", { value: m.price_cents / 100, currency: "USD", predicted_ltv: (12 * m.price_cents) / 100 }, { eventID: `member-${m.ref}` });
              window.gtag?.("event", "conversion", { send_to: ANALYTICS.purchaseConversion, value: m.price_cents / 100, currency: "USD", transaction_id: `member-${m.ref}` });
            }
            return setState("confirmed");
          }
        }
      } catch {}
      if (++tries < 15) timer = setTimeout(poll, 2000);
      else setState("pending");
    };
    poll();
    return () => clearTimeout(timer);
  }, []);

  const wrap = (c: React.ReactNode) => <div className="container-x py-16"><div className="mx-auto max-w-xl">{c}</div></div>;
  if (state === "loading") return wrap(<p className="py-16 text-center text-muted">Confirming your payment…</p>);
  if (state === "missing") return wrap(<Msg title="Nothing to show here" text={<>Looking for your booking? Check your confirmation email or call <a className="underline" href={PHONE.href}>{PHONE.label}</a>.</>} />);
  if (state === "pending") return wrap(<Msg title="Payment received — finishing up" text={<>Your confirmation email is on its way. If it doesn&apos;t arrive in a few minutes, call <a className="underline" href={PHONE.href}>{PHONE.label}</a>.</>} />);

  if (member)
    return wrap(
      <div className="card p-8 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-gold"><Check className="h-7 w-7" /></span>
        <h1 className="mt-5 text-3xl font-extrabold">Welcome to the club, {member.first_name}!</h1>
        <p className="mt-2 text-muted">Your membership is active. A welcome email is on its way.</p>
        <dl className="mt-6 space-y-2 rounded-xl bg-paper p-5 text-left text-[15px]">
          <div className="flex justify-between"><dt className="text-muted">Plan</dt><dd className="font-semibold">{member.plan}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Plate</dt><dd className="font-semibold">{member.plate}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Home location</dt><dd className="font-semibold">{member.location}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Price</dt><dd className="font-semibold">{money(member.price_cents)}/month</dd></div>
        </dl>
        <p className="mt-5 text-[15px] text-ink-2">Works at both locations — just give us your name or plate. Your free Deluxe wash is ready today.</p>
        <Link href="/" className="btn-dark mt-6">Back to home</Link>
      </div>,
    );

  const b = booking!;
  return wrap(
    <div className="card p-8">
      <div className="text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-gold"><Check className="h-7 w-7" /></span>
        <h1 className="mt-5 text-3xl font-extrabold">You&apos;re booked, {b.first_name}!</h1>
        <p className="mt-2 text-muted">A confirmation email is on its way.</p>
      </div>
      <div className="mt-6 space-y-2 rounded-xl bg-paper p-5 text-[15px]">
        <p className="flex gap-2 font-semibold"><Calendar className="mt-0.5 h-4 w-4" />{b.when}</p>
        <p className="flex gap-2"><Pin className="mt-0.5 h-4 w-4" />{b.location.name} — {b.location.address}</p>
      </div>
      <ul className="mt-5 space-y-1.5 text-[15px]">
        {b.items.map((i) => <li key={i.item_id} className="flex justify-between"><span>{i.name}</span><span>{money(i.price_cents)}</span></li>)}
      </ul>
      <div className="mt-4 space-y-1 border-t border-line pt-4 text-[15px]">
        <div className="flex justify-between"><span>Total</span><span className="font-bold">{money(b.subtotal_cents)}</span></div>
        <div className="flex justify-between"><span>Deposit paid</span><span>{money(b.deposit_cents)}</span></div>
        <div className="flex justify-between font-bold"><span>Due at the shop</span><span>{money(b.balance_cents)}</span></div>
      </div>
      <p className="mt-6 text-center text-[14px] text-muted">Need to change something? Call or text <a className="underline" href={PHONE.href}>{PHONE.label}</a>.</p>
    </div>,
  );
}

function Msg({ title, text }: { title: string; text: React.ReactNode }) {
  return <div className="card p-8 text-center"><h1 className="text-2xl font-extrabold">{title}</h1><p className="mt-3 text-muted">{text}</p></div>;
}
