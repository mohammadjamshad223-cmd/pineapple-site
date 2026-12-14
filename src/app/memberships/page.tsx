import Link from "next/link";
import { Html, metaFor } from "@/components/article";
import { Breadcrumbs, CtaBand, Faqs, JsonLd } from "@/components/blocks";
import { Arrow, Check } from "@/components/icons";
import { money } from "@/lib/catalog";
import { getCatalog } from "@/lib/catalog-server";
import { getPage } from "@/lib/content";

const page = getPage("/memberships/");
export const metadata = metaFor(page);
export const revalidate = 600;

export default async function Memberships() {
  const catalog = await getCatalog();
  const worth = page.sections.find((s) => /worth it/i.test(s.h ?? ""));
  const hand = page.sections.find((s) => /hand washing/i.test(s.h ?? ""));
  return (
    <>
      <JsonLd data={page.jsonld} />
      <section className="border-b border-line">
        <div className="container-x py-12 sm:py-16">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Memberships" }]} />
          <p className="eyebrow mb-3">Membership</p>
          <h1 className="h-display max-w-3xl">{page.h1}</h1>
          <Html html={page.intro[0]} className="mt-5 max-w-2xl text-[18px] leading-relaxed text-ink-2" />
        </div>
      </section>

      <section className="py-16">
        <div className="container-x">
          <h2 className="h-section mb-8">Choose your plan</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {catalog.memberships.plans.map((p) => (
              <article key={p.id} className={`card flex flex-col p-7 ${p.id === "suv" ? "ring-2 ring-gold" : ""}`}>
                <h3 className="text-xl font-extrabold">{p.name}</h3>
                <p className="mt-1 text-[14px] text-muted">{p.note}</p>
                <p className="mt-5"><span className="text-4xl font-extrabold">{money(p.price_cents)}</span><span className="text-muted"> /month</span></p>
                <ul className="mt-5 mb-7 space-y-2 text-[15px] text-ink-2">
                  {["Unlimited Starter washes", "Free Deluxe wash when you join", "30% off upgraded packages", "Both locations", "Month-to-month, cancel anytime"].map((t) => (
                    <li key={t} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-gold-dark" />{t}</li>
                  ))}
                </ul>
                <Link href={`/book/?type=membership&plan=${p.id}`} className="btn-primary mt-auto">Join — {money(p.price_cents)}/mo <Arrow /></Link>
              </article>
            ))}
          </div>
          <p className="mt-4 text-[14px] text-muted">Billed monthly through Stripe. No contracts and no cancellation fees.</p>
        </div>
      </section>

      {[worth, hand].filter(Boolean).map((s) => (
        <section key={s!.h} className="pb-12">
          <div className="container-x prose-pa max-w-3xl">
            <h2 className="mb-4 text-2xl font-extrabold text-ink sm:text-3xl">{s!.h}</h2>
            {s!.blocks.map((b, i) =>
              b.t === "p" ? <Html key={i} html={b.html} /> :
              b.t === "ul" ? <ul key={i}>{b.items.map((it, j) => <li key={j} className="relative pl-6 before:absolute before:left-1 before:top-[0.6em] before:h-2 before:w-2 before:rounded-full before:bg-gold" dangerouslySetInnerHTML={{ __html: it.html }} />)}</ul> : null,
            )}
          </div>
        </section>
      ))}
      <Faqs items={page.faqs} />
      <CtaBand heading="Your first visit is a free Deluxe wash" text="Join online in about a minute — pick your shop and vehicle size, then pay securely with Stripe." href="/book/?type=membership" label="Join now" />
    </>
  );
}
