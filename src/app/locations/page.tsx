import Link from "next/link";
import { metaFor } from "@/components/article";
import { Breadcrumbs, CtaBand, JsonLd, LocationCards } from "@/components/blocks";
import { getPage, pagesUnder } from "@/lib/content";

const page = getPage("/locations/");
export const metadata = metaFor(page);

export default function Locations() {
  const areas = pagesUnder("/areas/");
  return (
    <>
      <JsonLd data={page.jsonld} />
      <section className="container-x pt-12 sm:pt-16">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Locations" }]} />
        <h1 className="h-display">{page.h1}</h1>
        <p className="mt-4 max-w-2xl text-[18px] text-ink-2">{page.intro[0]}</p>
      </section>
      <LocationCards heading={false} />
      <section className="container-x pb-20">
        <h2 className="mb-5 text-2xl font-extrabold">Neighborhoods we serve</h2>
        <div className="flex flex-wrap gap-2">
          {areas.map((a) => (
            <Link key={a.path} href={a.path} className="rounded-full border border-line bg-white px-4 py-2 text-[14px] font-semibold hover:border-ink/40">
              {(a.h1 ?? "").replace(/^Hand Car Wash & Auto Detailing in /, "")}
            </Link>
          ))}
        </div>
      </section>
      <CtaBand />
    </>
  );
}
