import Link from "next/link";
import { metaFor } from "@/components/article";
import { Breadcrumbs, CtaBand, JsonLd } from "@/components/blocks";
import { getPage, resourceSummaries } from "@/lib/content";

const page = getPage("/resources/");
export const metadata = metaFor(page);

export default function Resources() {
  const list = resourceSummaries();
  return (
    <>
      <JsonLd data={page.jsonld} />
      <section className="container-x py-12 sm:py-16">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Guides" }]} />
        <h1 className="h-display">{page.h1}</h1>
        <p className="mt-4 max-w-2xl text-[18px] text-ink-2">{page.intro[0]}</p>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {list.map((r) => (
            <Link key={r.href} href={r.href} className="card flex flex-col p-6 hover:border-ink/30">
              <h2 className="text-[17px] font-extrabold leading-snug">{r.title}</h2>
              <p className="mt-2 text-[14px] text-muted">{r.summary}</p>
              <span className="mt-4 text-[14px] font-bold text-ink">Read guide →</span>
            </Link>
          ))}
        </div>
      </section>
      <CtaBand />
    </>
  );
}
