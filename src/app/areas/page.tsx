import Link from "next/link";
import { metaFor } from "@/components/article";
import { Breadcrumbs, CtaBand, JsonLd } from "@/components/blocks";
import { Arrow } from "@/components/icons";
import { getPage, pagesUnder } from "@/lib/content";

const page = getPage("/areas/");
export const metadata = metaFor(page);

export default function Areas() {
  const areas = pagesUnder("/areas/");
  return (
    <>
      <JsonLd data={page.jsonld} />
      <section className="container-x py-12 sm:py-16">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Areas" }]} />
        <h1 className="h-display">{page.h1}</h1>
        <p className="mt-4 max-w-2xl text-[18px] text-ink-2">{page.intro[0]}</p>
        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {areas.map((a) => (
            <Link key={a.path} href={a.path} className="card group flex items-center justify-between p-5 font-bold hover:border-ink/30">
              {(a.h1 ?? "").replace(/^Hand Car Wash & Auto Detailing in /, "")}
              <Arrow className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          ))}
        </div>
      </section>
      <CtaBand />
    </>
  );
}
