"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Arrow, Check, Clock } from "./icons";
import { durationLabel, money, OVERSIZE_NOTE, PACKAGE_HIGHLIGHTS, VEHICLE_LABELS, type Catalog, type VehicleSize } from "@/lib/catalog";

export function VehicleToggle({ value, onChange }: { value: VehicleSize; onChange: (v: VehicleSize) => void }) {
  return (
    <div role="radiogroup" aria-label="Vehicle size" className="inline-flex rounded-full border border-line bg-white p-1">
      {(Object.keys(VEHICLE_LABELS) as VehicleSize[]).map((v) => (
        <button key={v} role="radio" aria-checked={value === v} onClick={() => onChange(v)}
          className={`rounded-full px-3.5 py-2 text-[13px] font-bold transition-colors sm:px-5 sm:text-[14px] ${value === v ? "bg-ink text-white" : "text-ink-2 hover:text-ink"}`}>
          {VEHICLE_LABELS[v].short}
        </button>
      ))}
    </div>
  );
}

/** Wash packages with a vehicle-size switch. Every card books THAT package (pre-filled in the booking flow). */
export function WashPackages({ catalog, compact = false }: { catalog: Catalog; compact?: boolean }) {
  const [size, setSize] = useState<VehicleSize>("sedan");
  const pkgs = catalog.items.filter((i) => i.kind === "package" && i.category === "wash");
  return (
    <div>
      <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <p className="text-[15px] text-muted">Prices for: <span className="font-semibold text-ink">{VEHICLE_LABELS[size].long}</span></p>
        <VehicleToggle value={size} onChange={setSize} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {pkgs.map((p) => {
          const h = PACKAGE_HIGHLIGHTS[p.id];
          const featured = p.id === "executive";
          return (
            <article key={p.id} className={`card relative flex flex-col overflow-hidden ${featured ? "ring-2 ring-gold" : ""}`}>
              {h && (
                <div className={`relative aspect-[16/9] ${compact ? "hidden sm:block" : ""}`}>
                  <Image src={h.image} alt={`${p.name}: ${h.tagline}`} fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover" />
                </div>
              )}
              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-xl font-extrabold">{p.name}</h3>
                  {h?.badge && <span className="shrink-0 rounded-full bg-gold px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-black">{h.badge}</span>}
                </div>
                <p className="mt-1.5 text-[14px] text-muted">{h?.tagline ?? p.description}</p>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold">{money(p.prices[size])}</span>
                  <span className="flex items-center gap-1 text-[13px] text-muted"><Clock className="h-3.5 w-3.5" /> about {durationLabel(p.duration_min)}</span>
                </div>
                <ul className="mt-4 mb-6 space-y-2 text-[14px] text-ink-2">
                  {(h?.points ?? []).map((pt) => (
                    <li key={pt} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-gold-dark" />{pt}</li>
                  ))}
                </ul>
                <Link href={`/book/?service=${p.id}&vehicle=${size}`} className={`${featured ? "btn-primary" : "btn-dark"} mt-auto w-full`}>
                  Book {p.name} <Arrow />
                </Link>
              </div>
            </article>
          );
        })}
        <article className="card flex flex-col justify-center bg-gold-soft p-6">
          <h3 className="text-xl font-extrabold">Wash every week or two?</h3>
          <p className="mt-2 text-[15px] text-ink-2">Unlimited Starter washes from {money(Math.min(...catalog.memberships.plans.map((m) => m.price_cents)))}/month at both shops. Cancel anytime.</p>
          <Link href="/memberships/" className="btn-dark mt-5 self-start">See memberships <Arrow /></Link>
        </article>
      </div>
      <p className="mt-4 text-[13px] text-muted">{OVERSIZE_NOTE}. Walk-ins welcome, or book ahead to skip the wait.</p>
    </div>
  );
}

/** Protection, tint and add-ons as clean price lists. */
export function ProtectionAndExtras({ catalog }: { catalog: Catalog }) {
  const [size, setSize] = useState<VehicleSize>("sedan");
  const protection = catalog.items.filter((i) => i.kind === "package" && i.category !== "wash");
  const extras = catalog.items.filter((i) => i.kind === "addon");
  return (
    <div>
      <div className="mb-6 flex justify-end"><VehicleToggle value={size} onChange={setSize} /></div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h3 className="text-lg font-extrabold">Protection & tint</h3>
          <ul className="mt-4 divide-y divide-line">
            {protection.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <p className="font-semibold">{p.name}</p>
                  <p className="text-[13px] text-muted">{p.description} · about {durationLabel(p.duration_min)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="font-extrabold">{money(p.prices[size])}</span>
                  <Link href={`/book/?service=${p.id}&vehicle=${size}`} className="rounded-full border border-ink/15 px-3 py-1.5 text-[13px] font-bold hover:border-ink">Book</Link>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="card p-6">
          <h3 className="text-lg font-extrabold">Add-ons</h3>
          <p className="mt-1 text-[13px] text-muted">Add any of these to a wash while you book.</p>
          <ul className="mt-3 divide-y divide-line">
            {extras.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4 py-3">
                <span className="font-medium">{p.name}</span>
                <span className="font-bold">+{money(p.prices[size])}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
