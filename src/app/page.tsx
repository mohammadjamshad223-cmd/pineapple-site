import Image from "next/image";
import Link from "next/link";
import { WashPackages } from "@/components/packages";
import { BookButtons, CtaBand, Faqs, JsonLd, LocationCards, RatingPill, Reviews, TrustRow } from "@/components/blocks";
import { Arrow, Check } from "@/components/icons";
import { money } from "@/lib/catalog";
import { getCatalog } from "@/lib/catalog-server";
import { getPage } from "@/lib/content";
import { LOCATIONS } from "@/lib/site";

export const revalidate = 600;

export default async function Home() {
  const [catalog, page] = [await getCatalog(), getPage("/")];
  const plans = catalog.memberships.plans;
  return (
    <>
      <JsonLd data={page.jsonld} />

      {/* HERO: one message, one main button, real photo */}
      <section className="relative overflow-hidden bg-night text-white">
        <Image src="/images/business/team-hand-washing-jeep-houston.jpg" alt="Pineapple Autospa team hand washing a Jeep in Houston" fill priority sizes="100vw" className="object-cover opacity-45" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/10" />
        <div className="container-x relative py-20 sm:py-28 lg:py-32">
          <p className="eyebrow mb-4 !text-gold">Montrose · North Houston</p>
          <h1 className="h-display max-w-3xl">Houston&apos;s best hand car wash &amp; detailing</h1>
          <p className="mt-5 max-w-xl text-[18px] leading-relaxed text-white/80">
            Washed by hand, never by brushes. Book a time online in about a minute, or just pull in — we&apos;re open every day.
          </p>
          <div className="mt-8"><BookButtons dark label="Book a wash" /></div>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
            <RatingPill dark />
            <TrustRow dark />
          </div>
        </div>
      </section>

      {/* quick location picker straight into booking */}
      <section className="border-b border-line bg-white">
        <div className="container-x grid gap-3 py-5 sm:grid-cols-[auto_1fr_1fr] sm:items-center sm:gap-5">
          <p className="text-[14px] font-bold text-ink">Book at:</p>
          {LOCATIONS.map((l) => (
            <Link key={l.id} href={`/book/?location=${l.id}`} className="group flex items-center justify-between rounded-xl border border-line px-4 py-3 hover:border-ink/40">
              <span><span className="font-bold">{l.name}</span> <span className="text-[14px] text-muted">· {l.street}</span></span>
              <Arrow className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          ))}
        </div>
      </section>

      {/* PACKAGES */}
      <section className="py-20" id="packages">
        <div className="container-x">
          <p className="eyebrow mb-3">Wash packages</p>
          <h2 className="h-section">Pick your wash</h2>
          <p className="mt-3 max-w-2xl text-[17px] text-muted">Clear prices for your vehicle size. Tap a package to book it — you&apos;ll only pay a small deposit online.</p>
          <div className="mt-10"><WashPackages catalog={catalog} /></div>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/services/" className="btn-ghost">Ceramic coating, tint &amp; add-ons <Arrow /></Link>
            <Link href="/specials/polish-ceramic-coating-special/" className="btn-ghost">Polish + coating special <Arrow /></Link>
          </div>
        </div>
      </section>

      {/* MEMBERSHIP */}
      <section className="bg-night py-20 text-white">
        <div className="container-x grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="eyebrow mb-3 !text-gold">Membership</p>
            <h2 className="h-section">Unlimited hand washes. One flat monthly price.</h2>
            <ul className="mt-6 space-y-3 text-[16px] text-white/80">
              {["Unlimited Starter washes, inside and out", "Free Deluxe wash on the day you join", "30% off upgraded packages", "Use it at both shops · cancel anytime"].map((t) => (
                <li key={t} className="flex gap-2.5"><Check className="mt-1 h-4 w-4 shrink-0 text-gold" />{t}</li>
              ))}
            </ul>
            <Link href="/memberships/" className="btn-primary mt-8">Join the membership <Arrow /></Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {plans.map((p) => (
              <Link key={p.id} href={`/book/?type=membership&plan=${p.id}`} className="rounded-[var(--radius-card)] border border-white/15 bg-white/5 p-5 hover:border-gold">
                <p className="text-[14px] font-semibold text-white/70">{p.name}</p>
                <p className="mt-2 text-3xl font-extrabold">{money(p.price_cents)}</p>
                <p className="text-[13px] text-white/50">per month</p>
                <p className="mt-3 text-[13px] text-white/60">{p.note}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="py-20">
        <div className="container-x">
          <h2 className="h-section mb-10">How it works</h2>
          <ol className="grid gap-5 md:grid-cols-3">
            {[
              ["Book or walk in", "Pick a package, a shop and a time online. A small deposit holds your spot — or just pull in."],
              ["We wash it by hand", "Mitts, not spinning brushes. We walk around the car with you and confirm the price before we start."],
              ["Drive off clean", "Pay the rest at the shop. If anything was missed, tell us and we fix it on the spot."],
            ].map(([t, d], i) => (
              <li key={t} className="card p-6">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-gold text-[15px] font-extrabold text-black">{i + 1}</span>
                <h3 className="mt-4 text-xl font-extrabold">{t}</h3>
                <p className="mt-2 text-[15px] text-muted">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* REAL WORK */}
      <section className="pb-20">
        <div className="container-x">
          <div className="mb-8 flex items-end justify-between gap-4">
            <h2 className="h-section">Recent work</h2>
            <Link href="/gallery/" className="hidden font-bold text-ink sm:flex sm:items-center sm:gap-1.5">Full gallery <Arrow /></Link>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              ["lamborghini-urus-pineapple-autospa-houston.jpg", "Lamborghini Urus at Pineapple Autospa"],
              ["interior-detailing-g63-red-leather.jpg", "G63 red leather interior detail"],
              ["porsche-gt3-pair-tidwell-houston.jpg", "Two Porsche GT3s at the Tidwell shop"],
              ["truck-detailing-houston-pineapple-autospa.jpg", "Truck detailing in Houston"],
            ].map(([f, alt]) => (
              <div key={f} className="relative aspect-square overflow-hidden rounded-xl">
                <Image src={`/images/business/${f}`} alt={alt} fill sizes="(min-width:768px) 25vw, 50vw" className="object-cover" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <Reviews />
      <LocationCards />
      <Faqs items={page.faqs} />
      <CtaBand />
    </>
  );
}
