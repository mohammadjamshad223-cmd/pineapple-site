"use client";
// Membership sign-up → Stripe subscription checkout. Same request as the old site.
import { useState } from "react";
import { Check, Lock, Pin } from "@/components/icons";
import { money, type Catalog, type VehicleSize } from "@/lib/catalog";
import { api, ApiError, metaCookies, storage } from "@/lib/booking-api";
import { PHONE } from "@/lib/site";
import { Field, Shell } from "./booking-flow";

const PERKS = ["Unlimited Starter washes", "30% off every upgrade", "Free Deluxe wash the day you join", "Valid at both locations", "Month to month — no contract"];

export function MembershipJoin({ catalog, defaultLocation, defaultPlan }: { catalog: Catalog; defaultLocation: string; defaultPlan: string }) {
  const plans = catalog.memberships.plans;
  const [plan, setPlan] = useState<VehicleSize>((plans.find((p) => p.id === defaultPlan) ?? plans.find((p) => p.id === "suv") ?? plans[0]).id);
  const [location, setLocation] = useState(catalog.locations.some((l) => l.id === defaultLocation) ? defaultLocation : "");
  const [f, setF] = useState({ name: "", phone: "", email: "", plate: "", vehicle: "" });
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const cancelled = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("cancelled");
  const chosen = plans.find((p) => p.id === plan)!;
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!location) return setError("Choose your home location.");
    setBusy(true); setError(""); setFields({});
    try {
      const res = await api.membershipCheckout({
        location,
        plan_id: plan,
        plate: f.plate,
        vehicle_info: f.vehicle,
        customer: { name: f.name, phone: f.phone, email: f.email },
        website: (e.currentTarget.elements.namedItem("website") as HTMLInputElement).value,
        preview: storage.get("pineapple_preview") || undefined,
        source_url: window.location.href,
        ...metaCookies(),
      });
      window.fbq?.("track", "InitiateCheckout", { value: chosen.price_cents / 100, currency: "USD", content_ids: [`membership_${plan}`] });
      window.location.href = res.checkout_url; // → Stripe subscription checkout
    } catch (err) {
      setBusy(false);
      if (err instanceof ApiError && err.data.fallback) return window.location.reload();
      setFields((err as ApiError).data?.fields ?? {});
      setError((err as Error).message);
    }
  }

  const input = "w-full rounded-xl border border-line bg-white px-4 py-3 text-[16px] outline-none focus:border-ink";
  return (
    <Shell>
      <form onSubmit={submit} noValidate className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[1fr_340px]">
        <div>
          <p className="eyebrow mb-2">Join the membership</p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Unlimited hand washes</h1>
          {cancelled && <p className="mt-5 rounded-xl border border-gold bg-gold-soft px-4 py-3 text-[15px]">Payment was cancelled — nothing was charged. You can try again below.</p>}

          <p className="mt-8 mb-3 text-[13px] font-bold uppercase tracking-wider text-muted">Your vehicle</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {plans.map((p) => (
              <button type="button" key={p.id} onClick={() => setPlan(p.id)} aria-pressed={plan === p.id}
                className={`rounded-2xl border bg-white p-4 text-left ${plan === p.id ? "border-ink ring-1 ring-ink" : "border-line hover:border-ink/40"}`}>
                <span className="block font-bold">{p.name}</span>
                <span className="block text-[13px] text-muted">{p.note}</span>
                <span className="mt-2 block text-lg font-extrabold">{money(p.price_cents)}<span className="text-[13px] font-medium text-muted">/mo</span></span>
              </button>
            ))}
          </div>

          <p className="mt-8 mb-3 text-[13px] font-bold uppercase tracking-wider text-muted">Home shop</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {catalog.locations.map((l) => (
              <button type="button" key={l.id} onClick={() => setLocation(l.id)} aria-pressed={location === l.id}
                className={`rounded-2xl border bg-white p-4 text-left ${location === l.id ? "border-ink ring-1 ring-ink" : "border-line hover:border-ink/40"}`}>
                <span className="block font-bold">{l.name}</span>
                <span className="mt-0.5 flex gap-1 text-[13px] text-muted"><Pin className="mt-0.5 h-3.5 w-3.5 shrink-0" />{l.address}</span>
              </button>
            ))}
          </div>
          <p className="mt-2 text-[13px] text-muted">Your membership works at both shops.</p>

          <div className="mt-8 space-y-4">
            <input name="website" className="hidden" tabIndex={-1} autoComplete="off" />
            <Field label="Full name" error={fields.name}><input required autoComplete="name" value={f.name} onChange={set("name")} className={input} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Mobile phone" error={fields.phone}><input required type="tel" autoComplete="tel" value={f.phone} onChange={set("phone")} className={input} /></Field>
              <Field label="Email" error={fields.email}><input required type="email" autoComplete="email" value={f.email} onChange={set("email")} className={input} /></Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="License plate" error={fields.plate}><input required value={f.plate} onChange={set("plate")} className={`${input} uppercase`} /></Field>
              <Field label="Vehicle (optional)" error={fields.vehicle_info}><input placeholder="Make, model, color" value={f.vehicle} onChange={set("vehicle")} className={input} /></Field>
            </div>
          </div>
          {error && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[15px] text-red-800">{error}</p>}
          <button disabled={busy} className="btn-primary mt-6 w-full py-4 text-[16px] disabled:opacity-60"><Lock /> {busy ? "Opening secure checkout…" : `Join for ${money(chosen.price_cents)}/month`}</button>
          <p className="mt-3 text-center text-[13px] text-muted">Secure payment by Stripe · Cancel anytime · Questions? <a href={PHONE.href} className="underline">{PHONE.label}</a></p>
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6">
            <p className="text-[13px] font-bold uppercase tracking-wider text-muted">Every plan includes</p>
            <ul className="mt-4 space-y-2.5 text-[15px]">{PERKS.map((p) => <li key={p} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-gold-dark" />{p}</li>)}</ul>
            <div className="mt-5 flex justify-between border-t border-line pt-4"><span>{chosen.name}</span><span className="font-extrabold">{money(chosen.price_cents)}/mo</span></div>
          </div>
        </aside>
      </form>
    </Shell>
  );
}
