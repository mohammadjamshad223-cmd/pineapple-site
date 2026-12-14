"use client";
// Booking flow. Talks to the booking server with exactly the same requests as the old site,
// so Stripe deposits, slot holds, cancellations and confirmations keep working unchanged.
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Back, Calendar, Check, Clock, Lock, Phone, Pin } from "@/components/icons";
import { durationLabel, money, VEHICLE_LABELS, type Catalog, type VehicleSize } from "@/lib/catalog";
import { addDays, api, ApiError, formatDay, formatTime, metaCookies, shopToday, storage, trackUpsell, type Availability, type Upsells } from "@/lib/booking-api";
import { MembershipJoin } from "./membership-join";
import { PHONE } from "@/lib/site";

type Step = "setup" | "service" | "upgrade" | "addons" | "time" | "details";
type Draft = {
  step: Step;
  location: string;
  vehicle: VehicleSize | "";
  packageId: string;
  upgradedFrom: string | null;
  extras: string[];
  date: string;
  time: string;
  customer: { name: string; email: string; phone: string };
  vehicleInfo: string;
  notes: string;
};
const DRAFT_KEY = "pineapple_booking_draft";
const EMPTY: Draft = { step: "setup", location: "", vehicle: "", packageId: "", upgradedFrom: null, extras: [], date: "", time: "", customer: { name: "", email: "", phone: "" }, vehicleInfo: "", notes: "" };
type Cart = { lines: { id: string; name: string; price: number }[]; subtotal: number; deposit: number; balance: number };
const STAGES = ["Vehicle", "Service", "Extras", "Time", "Your details"];
const STAGE_OF: Record<Step, number> = { setup: 0, service: 1, upgrade: 2, addons: 2, time: 3, details: 4 };
const GROUPS = [
  { title: "Hand wash & detail", categories: ["wash"] },
  { title: "Protection & tint", categories: ["ceramic", "tint"] },
];

export function BookingFlow() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [mode, setMode] = useState<"loading" | "ready" | "join" | "unavailable">("loading");
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [offers, setOffers] = useState<Upsells | null>(null);
  const [notice, setNotice] = useState("");
  const [defaults, setDefaults] = useState<{ location: string; plan: string }>({ location: "", plan: "" });
  const top = useRef<HTMLDivElement>(null);

  // Load prices, read link parameters (?location, ?service / ?package, ?vehicle, ?type=membership, ?cancelled).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const isMembership = q.get("type") === "membership";
    if (q.get("preview")) storage.set("pineapple_preview", q.get("preview")!);
    setDefaults({ location: q.get("location") ?? "", plan: q.get("plan") ?? "" });
    api
      .catalog(storage.get("pineapple_preview") || undefined)
      .then(async (c) => {
        setCatalog(c);
        if (isMembership) return setMode(c.enabled && c.memberships?.ready ? "join" : "unavailable");
        if (!c.enabled) return setMode("unavailable");
        const saved = storage.get(DRAFT_KEY);
        const cancelled = q.get("cancelled");
        let d: Draft = { ...EMPTY };
        if (saved && cancelled) {
          // Came back from Stripe without paying: free the held slot, restore their details.
          try { d = { ...EMPTY, ...JSON.parse(saved), step: "details" }; } catch {}
          api.release(cancelled).catch(() => {});
          setNotice("Payment was cancelled — nothing was charged. Your details are saved; pay the deposit when you're ready to lock in your slot.");
        } else {
          const loc = q.get("location");
          if (c.locations.some((l) => l.id === loc)) d.location = loc!;
          const veh = q.get("vehicle") as VehicleSize | null;
          if (veh && c.vehicle_sizes.includes(veh)) d.vehicle = veh;
          const svc = q.get("service") ?? q.get("package");
          if (c.items.some((i) => i.id === svc && i.kind === "package")) d.packageId = svc!;
        }
        setDraft(d);
        setMode("ready");
      })
      .catch(() => setMode("unavailable"));
  }, []);

  useEffect(() => {
    if (mode === "ready") storage.set(DRAFT_KEY, JSON.stringify(draft));
  }, [draft, mode]);

  const items = useMemo(() => Object.fromEntries((catalog?.items ?? []).map((i) => [i.id, i])), [catalog]);
  const update = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));
  const goTo = (step: Step) => {
    setNotice("");
    update({ step });
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const cart = useMemo((): Cart | null => {
    if (!catalog || !draft.packageId || !draft.vehicle || !items[draft.packageId]) return null;
    const lines = [draft.packageId, ...draft.extras].filter((id) => items[id]).map((id) => ({ id, name: items[id].name, price: items[id].prices[draft.vehicle as VehicleSize] ?? 0 }));
    const subtotal = lines.reduce((s, l) => s + l.price, 0);
    const deposit = Math.round((subtotal * catalog.deposit_percent) / 100);
    return { lines, subtotal, deposit, balance: subtotal - deposit };
  }, [catalog, draft.packageId, draft.extras, draft.vehicle, items]);

  const loadOffers = useCallback(
    async (packageId: string, extras: string[] = []) => {
      setOffers(null);
      const o = await api.upsells(draft.vehicle as VehicleSize, packageId, extras);
      setOffers(o);
      return o;
    },
    [draft.vehicle],
  );

  async function choosePackage(id: string) {
    update({ packageId: id, upgradedFrom: null, extras: [], time: "" });
    try {
      const o = await loadOffers(id, []);
      goTo(o.upgrade ? "upgrade" : "addons");
    } catch {
      setNotice("Couldn't load options. Please try again.");
    }
  }

  async function answerUpgrade(accept: boolean) {
    const up = offers?.upgrade;
    if (!up) return goTo("addons");
    trackUpsell(draft.location, [{ trigger_item_id: draft.packageId, offer_item_id: up.item_id, screen: "upgrade", action: accept ? "accept" : "decline" }]);
    if (accept) {
      update({ packageId: up.item_id, upgradedFrom: draft.packageId, extras: [] });
      await loadOffers(up.item_id, []).catch(() => {});
    }
    goTo("addons");
  }

  // After vehicle + shop: skip the service list if a package was chosen on the previous page.
  async function afterSetup() {
    if (draft.packageId) return choosePackage(draft.packageId);
    goTo("service");
  }

  if (mode === "loading") return <Shell><p className="py-24 text-center text-muted">Loading prices and open times…</p></Shell>;
  if (mode === "unavailable" || !catalog) return <Unavailable />;
  if (mode === "join") return <MembershipJoin catalog={catalog} defaultLocation={defaults.location} defaultPlan={defaults.plan} />;

  const loc = catalog.locations.find((l) => l.id === draft.location);
  const stage = STAGE_OF[draft.step];

  return (
    <Shell>
      <div ref={top} className="scroll-mt-24" />
      <Progress stage={stage} />
      {notice && <p className="mb-6 rounded-xl border border-gold bg-gold-soft px-4 py-3 text-[15px]">{notice}</p>}
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          {draft.step !== "setup" && (
            <button onClick={() => goTo(prevStep(draft, offers))} className="mb-5 flex items-center gap-1 text-[14px] font-semibold text-muted hover:text-ink"><Back /> Back</button>
          )}

          {draft.step === "setup" && (
            <section>
              <Title eyebrow="Book online" title="Where and what are we washing?" />
              <Label>Shop</Label>
              <div className="mb-8 grid gap-3 sm:grid-cols-2">
                {catalog.locations.map((l) => (
                  <Choice key={l.id} selected={draft.location === l.id} onClick={() => update({ location: l.id })}>
                    <span className="block font-bold">{l.name}</span>
                    <span className="mt-0.5 flex items-start gap-1 text-[13px] text-muted"><Pin className="mt-0.5 h-3.5 w-3.5 shrink-0" />{l.address}</span>
                  </Choice>
                ))}
              </div>
              <Label>Vehicle size</Label>
              <div className="mb-8 grid gap-3 sm:grid-cols-3">
                {catalog.vehicle_sizes.map((v) => (
                  <Choice key={v} selected={draft.vehicle === v} onClick={() => update({ vehicle: v, time: "" })}>
                    <span className="font-bold">{VEHICLE_LABELS[v].long}</span>
                  </Choice>
                ))}
              </div>
              {draft.packageId && items[draft.packageId] && (
                <p className="mb-6 flex items-center gap-2 text-[15px]"><Check className="h-4 w-4 text-gold-dark" /> Service: <b>{items[draft.packageId].name}</b> <button className="text-[13px] font-semibold text-muted underline" onClick={() => update({ packageId: "" })}>change</button></p>
              )}
              <Primary disabled={!draft.location || !draft.vehicle} onClick={afterSetup}>Continue</Primary>
            </section>
          )}

          {draft.step === "service" && draft.vehicle && (
            <section>
              <Title eyebrow={`${loc?.name} · ${VEHICLE_LABELS[draft.vehicle].long}`} title="Choose your service" />
              {GROUPS.map((g) => (
                <div key={g.title} className="mb-8">
                  <Label>{g.title}</Label>
                  <div className="grid gap-3">
                    {catalog.items.filter((i) => i.kind === "package" && g.categories.includes(i.category)).map((i) => (
                      <Choice key={i.id} selected={draft.packageId === i.id} onClick={() => choosePackage(i.id)}>
                        <span className="flex items-start justify-between gap-4">
                          <span>
                            <span className="block font-bold">{i.name}</span>
                            <span className="mt-0.5 block text-[13px] text-muted">{i.description}</span>
                            <span className="mt-1 flex items-center gap-1 text-[12px] text-muted"><Clock className="h-3 w-3" /> about {durationLabel(i.duration_min)}</span>
                          </span>
                          <span className="shrink-0 text-[17px] font-extrabold">{money(i.prices[draft.vehicle as VehicleSize])}</span>
                        </span>
                      </Choice>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          )}

          {draft.step === "upgrade" && offers?.upgrade && <UpgradeStep offers={offers} location={draft.location} packageId={draft.packageId} onAnswer={answerUpgrade} currentName={items[draft.packageId]?.name} />}

          {draft.step === "addons" && (
            <AddonsStep
              offers={offers}
              draft={draft}
              packageName={items[draft.packageId]?.name}
              upgradedName={draft.upgradedFrom ? items[draft.upgradedFrom]?.name : undefined}
              onToggle={(id) => update({ extras: draft.extras.includes(id) ? draft.extras.filter((e) => e !== id) : [...draft.extras, id], time: "" })}
              onContinue={() => {
                const featured = (offers?.addons ?? []).filter((a) => a.featured);
                const ev = featured.map((a) => ({ trigger_item_id: draft.packageId, offer_item_id: a.item_id, screen: "addons" as const, action: draft.extras.includes(a.item_id) ? ("accept" as const) : ("decline" as const) }));
                draft.extras.filter((id) => !featured.some((a) => a.item_id === id)).forEach((id) => ev.push({ trigger_item_id: draft.packageId, offer_item_id: id, screen: "addons", action: "accept" }));
                trackUpsell(draft.location, ev);
                update({ time: "" });
                goTo("time");
              }}
            />
          )}

          {draft.step === "time" && <TimeStep draft={draft} update={update} onContinue={() => goTo("details")} />}

          {draft.step === "details" && cart && <DetailsStep draft={draft} update={update} cart={cart} catalog={catalog} goTo={goTo} />}
        </div>

        <Summary draft={draft} cart={cart} catalog={catalog} locName={loc?.name} />
      </div>
    </Shell>
  );
}

function prevStep(d: Draft, offers: Upsells | null): Step {
  switch (d.step) {
    case "service": return "setup";
    case "upgrade": return "service";
    case "addons": return d.upgradedFrom || offers?.upgrade ? "upgrade" : "service";
    case "time": return "addons";
    case "details": return "time";
    default: return "setup";
  }
}

/* ---------- steps ---------- */

function UpgradeStep({ offers, location, packageId, onAnswer, currentName }: { offers: Upsells; location: string; packageId: string; onAnswer: (a: boolean) => Promise<void> | void; currentName?: string }) {
  const up = offers.upgrade!;
  const seen = useRef("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const key = `${packageId}>${up.item_id}`;
    if (seen.current !== key) {
      seen.current = key;
      trackUpsell(location, [{ trigger_item_id: packageId, offer_item_id: up.item_id, screen: "upgrade", action: "view" }]);
    }
  }, [location, packageId, up.item_id]);
  const answer = async (a: boolean) => { setBusy(true); await onAnswer(a); setBusy(false); };
  return (
    <section>
      <Title eyebrow="Recommended upgrade" title={`Upgrade to ${up.name}?`} />
      <div className="card p-6">
        <p className="text-[16px] text-ink-2">{up.description}</p>
        <div className="mt-5 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-paper p-3"><p className="text-[12px] text-muted">{currentName}</p><p className="font-bold">{money(up.base_price_cents)}</p></div>
          <div className="rounded-xl bg-paper p-3"><p className="text-[12px] text-muted">{up.name}</p><p className="font-bold">{money(up.price_cents)}</p></div>
          <div className="rounded-xl bg-gold-soft p-3"><p className="text-[12px] text-muted">Difference</p><p className="font-extrabold">+{money(up.difference_cents)}</p></div>
        </div>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Primary disabled={busy} onClick={() => answer(true)}>Upgrade for +{money(up.difference_cents)}</Primary>
        <button disabled={busy} onClick={() => answer(false)} className="btn-ghost w-full">No thanks, keep {currentName}</button>
      </div>
    </section>
  );
}

function AddonsStep({ offers, draft, packageName, upgradedName, onToggle, onContinue }: { offers: Upsells | null; draft: Draft; packageName?: string; upgradedName?: string; onToggle: (id: string) => void; onContinue: () => void }) {
  const featured = (offers?.addons ?? []).filter((a) => a.featured);
  const more = (offers?.addons ?? []).filter((a) => !a.featured);
  const seen = useRef("");
  useEffect(() => {
    if (featured.length && seen.current !== draft.packageId) {
      seen.current = draft.packageId;
      trackUpsell(draft.location, featured.map((a) => ({ trigger_item_id: draft.packageId, offer_item_id: a.item_id, screen: "addons" as const, action: "view" as const })));
    }
  }, [draft.packageId, draft.location, featured]);
  const row = (a: Upsells["addons"][number]) => (
    <Choice key={a.item_id} selected={draft.extras.includes(a.item_id)} onClick={() => onToggle(a.item_id)}>
      <span className="flex items-center justify-between gap-4">
        <span className="flex items-start gap-3">
          <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border ${draft.extras.includes(a.item_id) ? "border-ink bg-ink text-white" : "border-line"}`}>{draft.extras.includes(a.item_id) && <Check className="h-3.5 w-3.5" />}</span>
          <span><span className="block font-bold">{a.name}</span>{a.description && <span className="block text-[13px] text-muted">{a.description}</span>}</span>
        </span>
        <span className="shrink-0 font-bold">+{money(a.price_cents)}</span>
      </span>
    </Choice>
  );
  return (
    <section>
      <Title eyebrow="Extras" title="Add anything else?" />
      <p className="-mt-3 mb-6 text-[15px] text-muted">{upgradedName ? `${packageName} — upgraded. ` : ""}Extras are optional.</p>
      {!offers && <p className="text-muted">Loading…</p>}
      {featured.length > 0 && (<><Label>Recommended with {packageName}</Label><div className="mb-8 grid gap-3">{featured.map(row)}</div></>)}
      {more.length > 0 && (<><Label>More extras</Label><div className="mb-8 grid gap-3">{more.map(row)}</div></>)}
      <Primary onClick={onContinue}>{draft.extras.length ? "Continue" : "Skip extras"}</Primary>
    </section>
  );
}

function TimeStep({ draft, update, onContinue }: { draft: Draft; update: (p: Partial<Draft>) => void; onContinue: () => void }) {
  const today = shopToday();
  const [from, setFrom] = useState(today);
  const [data, setData] = useState<Availability | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    setData(null);
    setError("");
    api.availability(draft.location, draft.packageId, draft.extras, from, 14)
      .then((a) => {
        if (!live) return;
        setData(a);
        const days = Object.keys(a.days).filter((d) => a.days[d].length);
        if (!draft.date || !a.days[draft.date]?.length) update({ date: days[0] ?? "", time: "" });
      })
      .catch(() => live && setError("Couldn't load open times. Please try again or call us."));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.location, draft.packageId, draft.extras.join(","), from]);

  const days = data ? Object.keys(data.days) : [];
  const slots = data && draft.date ? data.days[draft.date] ?? [] : [];
  const groups: [string, string[]][] = [
    ["Morning", slots.filter((t) => t < "12:00")],
    ["Afternoon", slots.filter((t) => t >= "12:00" && t < "17:00")],
    ["Evening", slots.filter((t) => t >= "17:00")],
  ].filter(([, s]) => (s as string[]).length) as [string, string[]][];

  return (
    <section>
      <Title eyebrow="Schedule" title="Pick a date & time" />
      {data && <p className="-mt-3 mb-6 flex items-center gap-1.5 text-[15px] text-muted"><Clock /> Takes about {durationLabel(data.duration_min)}</p>}
      {error && <p className="mb-4 text-red-700">{error}</p>}
      <div className="mb-3 flex items-center justify-between">
        <Label>{data ? formatDay(days[0] ?? from, { month: "long", year: "numeric" }) : "Loading…"}</Label>
        <div className="flex gap-2 text-[13px] font-semibold">
          <button disabled={from <= today} onClick={() => setFrom(addDays(from, -14))} className="rounded-full border border-line px-3 py-1.5 disabled:opacity-40">← Earlier</button>
          <button onClick={() => setFrom(addDays(from, 14))} className="rounded-full border border-line px-3 py-1.5">Later →</button>
        </div>
      </div>
      <div className="-mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-2">
        {days.map((d) => {
          const open = data!.days[d].length > 0;
          const sel = draft.date === d;
          return (
            <button key={d} disabled={!open} onClick={() => update({ date: d, time: "" })}
              className={`w-[72px] shrink-0 rounded-xl border py-2.5 text-center transition-colors disabled:opacity-35 ${sel ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40"}`}>
              <span className="block text-[11px] font-semibold uppercase tracking-wide opacity-70">{formatDay(d, { weekday: "short" })}</span>
              <span className="block text-lg font-extrabold">{formatDay(d, { day: "numeric" })}</span>
            </button>
          );
        })}
      </div>
      {data && !draft.date && <p className="text-[15px] text-muted">No open times in these two weeks. Try later dates or call <a className="font-semibold text-ink underline" href={PHONE.href}>{PHONE.label}</a>.</p>}
      {groups.map(([label, ts]) => (
        <div key={label} className="mb-6">
          <Label>{label}</Label>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {ts.map((t) => (
              <button key={t} onClick={() => update({ time: t })} className={`rounded-xl border py-2.5 text-[14px] font-semibold ${draft.time === t ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40"}`}>{formatTime(t)}</button>
            ))}
          </div>
        </div>
      ))}
      <Primary disabled={!draft.date || !draft.time} onClick={onContinue}>Continue</Primary>
    </section>
  );
}

function DetailsStep({ draft, update, cart, catalog, goTo }: { draft: Draft; update: (p: Partial<Draft>) => void; cart: Cart; catalog: Catalog; goTo: (s: Step) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const setCustomer = (p: Partial<Draft["customer"]>) => update({ customer: { ...draft.customer, ...p } });

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setFields({});
    try {
      const res = await api.checkout({
        location: draft.location,
        vehicle_size: draft.vehicle,
        package_id: draft.packageId,
        upgraded_from: draft.upgradedFrom,
        extra_ids: draft.extras,
        date: draft.date,
        time: draft.time,
        customer: draft.customer,
        vehicle_info: draft.vehicleInfo,
        notes: draft.notes,
        website: (e.currentTarget.elements.namedItem("website") as HTMLInputElement).value,
        preview: storage.get("pineapple_preview") || undefined,
        source_url: window.location.href,
        ...metaCookies(),
      });
      window.fbq?.("track", "InitiateCheckout", { value: cart.subtotal / 100, currency: "USD", num_items: cart.lines.length });
      window.location.href = res.checkout_url; // → Stripe Checkout
    } catch (err) {
      setBusy(false);
      if (err instanceof ApiError && err.data.slot_taken) {
        update({ time: "" });
        goTo("time");
        return;
      }
      if (err instanceof ApiError && err.data.fallback) return window.location.reload();
      setFields((err as ApiError).data?.fields ?? {});
      setError((err as Error).message);
    }
  }
  const input = "w-full rounded-xl border border-line bg-white px-4 py-3 text-[16px] outline-none focus:border-ink";
  return (
    <form onSubmit={submit} noValidate>
      <Title eyebrow="Almost done" title="Your details" />
      <div className="mb-8 space-y-4">
        <input name="website" className="hidden" tabIndex={-1} autoComplete="off" />
        <Field label="Full name" error={fields.name}><input required autoComplete="name" value={draft.customer.name} onChange={(e) => setCustomer({ name: e.target.value })} className={input} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Mobile phone" error={fields.phone}><input required type="tel" inputMode="tel" autoComplete="tel" placeholder="(713) 555-0100" value={draft.customer.phone} onChange={(e) => setCustomer({ phone: e.target.value })} className={input} /></Field>
          <Field label="Email" error={fields.email}><input required type="email" inputMode="email" autoComplete="email" value={draft.customer.email} onChange={(e) => setCustomer({ email: e.target.value })} className={input} /></Field>
        </div>
        <Field label="Vehicle (optional)" error={fields.vehicle_info}><input placeholder="Make, model, color" value={draft.vehicleInfo} onChange={(e) => update({ vehicleInfo: e.target.value })} className={input} /></Field>
        <Field label="Notes (optional)" error={fields.notes}><textarea rows={3} value={draft.notes} onChange={(e) => update({ notes: e.target.value })} className={input} /></Field>
      </div>
      <div className="card mb-6 p-5">
        <div className="flex items-center justify-between text-[15px]"><span>Due today ({catalog.deposit_percent}% deposit)</span><span className="text-xl font-extrabold">{money(cart.deposit)}</span></div>
        <p className="mt-1 text-[13px] text-muted">{catalog.balance_policy} Your deposit is applied to the total.</p>
      </div>
      {error && <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[15px] text-red-800">{error}</p>}
      <button disabled={busy} className="btn-primary w-full py-4 text-[16px] disabled:opacity-60"><Lock /> {busy ? "Opening secure checkout…" : `Pay ${money(cart.deposit)} deposit`}</button>
      <p className="mt-3 text-center text-[13px] text-muted">Secure payment by Stripe · Questions? <a href={PHONE.href} className="underline">{PHONE.label}</a></p>
    </form>
  );
}

/* ---------- pieces ---------- */

function Summary({ draft, cart, catalog, locName }: { draft: Draft; cart: Cart | null; catalog: Catalog; locName?: string }) {
  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <div className="card p-6">
        <p className="text-[13px] font-bold uppercase tracking-wider text-muted">Your booking</p>
        <dl className="mt-3 space-y-1.5 text-[15px]">
          {locName && <div className="flex gap-2"><Pin className="mt-1 h-3.5 w-3.5 shrink-0" /><span>{locName}</span></div>}
          {draft.vehicle && <div className="text-ink-2">{VEHICLE_LABELS[draft.vehicle].long}</div>}
          {draft.date && draft.time && <div className="flex gap-2"><Calendar className="mt-1 h-3.5 w-3.5 shrink-0" /><span>{formatDay(draft.date)} · {formatTime(draft.time)}</span></div>}
        </dl>
        {cart ? (
          <>
            <ul className="mt-4 space-y-1.5 border-t border-line pt-4 text-[15px]">
              {cart.lines.map((l) => <li key={l.id} className="flex justify-between gap-3"><span>{l.name}</span><span className="font-semibold">{money(l.price)}</span></li>)}
            </ul>
            <div className="mt-4 space-y-1 border-t border-line pt-4 text-[15px]">
              <div className="flex justify-between"><span>Total</span><span className="font-bold">{money(cart.subtotal)}</span></div>
              <div className="flex justify-between"><span>Deposit today ({catalog.deposit_percent}%)</span><span className="font-extrabold">{money(cart.deposit)}</span></div>
              <div className="flex justify-between text-muted"><span>Pay at the shop</span><span>{money(cart.balance)}</span></div>
            </div>
          </>
        ) : (
          <p className="mt-4 border-t border-line pt-4 text-[14px] text-muted">Pick a service to see your total. You&apos;ll pay a {catalog.deposit_percent}% deposit online and the rest at the shop.</p>
        )}
      </div>
      <p className="mt-4 text-center text-[13px] text-muted">Prefer to talk? <a href={PHONE.href} className="font-semibold text-ink underline">Call or text {PHONE.label}</a></p>
    </aside>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  return <div className="container-x py-10 sm:py-14">{children}</div>;
}
function Progress({ stage }: { stage: number }) {
  return (
    <div className="mb-8">
      <p className="mb-2 text-[13px] font-semibold text-muted">Step {stage + 1} of {STAGES.length} · {STAGES[stage]}</p>
      <div className="grid grid-cols-5 gap-1.5">{STAGES.map((s, i) => <span key={s} className={`h-1.5 rounded-full ${i <= stage ? "bg-gold" : "bg-line"}`} />)}</div>
    </div>
  );
}
function Title({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (<div className="mb-6"><p className="eyebrow mb-2">{eyebrow}</p><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1></div>);
}
function Label({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 text-[13px] font-bold uppercase tracking-wider text-muted">{children}</p>;
}
function Choice({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected}
      className={`w-full rounded-2xl border bg-white p-4 text-left transition-colors ${selected ? "border-ink ring-1 ring-ink" : "border-line hover:border-ink/40"}`}>
      {children}
    </button>
  );
}
function Primary({ disabled, onClick, children }: { disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" disabled={disabled} onClick={onClick} className="btn-primary w-full py-4 text-[16px] disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto sm:px-10">{children}</button>;
}
export function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[14px] font-semibold">{label}</span>
      {children}
      {error && <span className="mt-1 block text-[13px] font-medium text-red-700">{error}</span>}
    </label>
  );
}

function Unavailable() {
  return (
    <Shell>
      <div className="mx-auto max-w-xl py-16 text-center">
        <h1 className="text-3xl font-extrabold">Online booking is taking a short break</h1>
        <p className="mt-3 text-[17px] text-muted">Call or text us and we&apos;ll book you in — or just pull in, walk-ins are welcome at both shops.</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <a href={PHONE.href} className="btn-primary"><Phone /> Call or text {PHONE.label}</a>
          <Link href="/locations/" className="btn-ghost">Find a shop</Link>
        </div>
      </div>
    </Shell>
  );
}
