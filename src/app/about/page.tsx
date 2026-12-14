import Image from "next/image";
import { Html, metaFor } from "@/components/article";
import { Breadcrumbs, CtaBand, JsonLd, LocationCards, Reviews } from "@/components/blocks";
import { getPage } from "@/lib/content";
import { SOCIAL } from "@/lib/site";

const page = getPage("/about/");
export const metadata = metaFor(page);

export default function About() {
  const [method, passion] = page.sections;
  const paras = (s: typeof method) => s.blocks.filter((b) => b.t === "p").map((b) => (b as { html: string }).html);
  const pillars = paras(method).slice(2);
  return (
    <>
      <JsonLd data={page.jsonld} />
      <section className="border-b border-line">
        <div className="container-x grid gap-10 py-12 sm:py-16 lg:grid-cols-2 lg:items-center">
          <div>
            <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "About" }]} />
            <p className="eyebrow mb-3">About us</p>
            <h1 className="h-display">{page.h1}</h1>
            <p className="mt-5 text-[18px] text-ink-2">{page.intro[0]}</p>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)]">
            <Image src="/images/opt/pineapple-autospa-team.webp" alt="The Pineapple Autospa team" fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
          </div>
        </div>
      </section>
      <section className="py-16">
        <div className="container-x grid gap-12 lg:grid-cols-2">
          <div className="prose-pa">
            <h2 className="mb-4 text-3xl font-extrabold text-ink">{method.h}</h2>
            {paras(method).slice(0, 2).map((h, i) => <Html key={i} html={h} />)}
          </div>
          <div className="prose-pa">
            <h2 className="mb-4 text-3xl font-extrabold text-ink">{passion.h}</h2>
            {paras(passion).map((h, i) => <Html key={i} html={h} />)}
          </div>
        </div>
        <div className="container-x mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: pillars.length / 2 }, (_, i) => (
            <div key={i} className="card p-6">
              <p className="text-lg font-extrabold">{pillars[i * 2]}</p>
              <p className="mt-1 text-[15px] text-muted">{pillars[i * 2 + 1]}</p>
            </div>
          ))}
        </div>
        <p className="container-x mt-8 text-[15px] text-muted">Follow our latest work on <a className="font-semibold text-ink underline decoration-gold" href={SOCIAL.facebook}>Facebook</a>.</p>
      </section>
      <Reviews />
      <LocationCards />
      <CtaBand />
    </>
  );
}
