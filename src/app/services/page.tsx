import Link from "next/link";
import { metaFor } from "@/components/article";
import { BookButtons, Breadcrumbs, CtaBand, JsonLd } from "@/components/blocks";
import { Arrow } from "@/components/icons";
import { ProtectionAndExtras, WashPackages } from "@/components/packages";
import { getCatalog } from "@/lib/catalog";
import { getPage } from "@/lib/content";
import { PHONE, SERVICE_PAGES } from "@/lib/site";

const page = getPage("/services/");
export const metadata = metaFor(page);
export const revalidate = 600;

const CORRECTION = [
  { name: "Paint Correction — 1 Step", desc: "Removes swirl marks, light scratches and dullness while restoring deep gloss.", prices: ["$299.99", "$324.99", "$349.99"] },
  { name: "Paint Correction — 2 Step", desc: "Removes moderate-to-heavy imperfections for a showroom, mirror-like finish.", prices: ["$499.99", "$524.99", "$549.99"] },
];

export default async function Services() {
  const catalog = await getCatalog();
  return (
    <>
      <JsonLd data={page.jsonld} />
      <section className="border-b border-line">
        <div className="container-x py-12 sm:py-16">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Services" }]} />
          <h1 className="h-display max-w-3xl">Services &amp; prices</h1>
          <p className="mt-5 max-w-2xl text-[18px] text-ink-2">{page.intro[0]}</p>
          <div className="mt-8"><BookButtons /></div>
        </div>
      </section>

      <section className="py-16">
        <div className="container-x">
          <h2 className="h-section mb-8">Wash &amp; detail packages</h2>
          <WashPackages catalog={catalog} compact />
        </div>
      </section>

      <section className="pb-16">
        <div className="container-x">
          <h2 className="h-section mb-2">Protection, tint &amp; add-ons</h2>
          <ProtectionAndExtras catalog={catalog} />
        </div>
      </section>

      <section className="pb-16">
        <div className="container-x">
          <div className="card p-6">
            <h3 className="text-lg font-extrabold">Paint correction</h3>
            <p className="mt-1 text-[14px] text-muted">Sedan / mid-size SUV / truck. Call or text and we&apos;ll look at your paint and book you in.</p>
            <ul className="mt-3 divide-y divide-line">
              {CORRECTION.map((c) => (
                <li key={c.name} className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div><p className="font-semibold">{c.name}</p><p className="text-[13px] text-muted">{c.desc}</p></div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold">{c.prices.join(" / ")}</span>
                    <a href={PHONE.href} className="rounded-full border border-ink/15 px-3 py-1.5 text-[13px] font-bold hover:border-ink">Call</a>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="pb-20">
        <div className="container-x">
          <h2 className="h-section mb-6">Every service in detail</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[...SERVICE_PAGES, { href: "/specials/polish-ceramic-coating-special/", label: "Polish + Coating Special" }].map((s) => (
              <Link key={s.href} href={s.href} className="card group flex items-center justify-between p-5 font-bold hover:border-ink/30">
                {s.label}<Arrow className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
