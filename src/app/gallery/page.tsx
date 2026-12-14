import Image from "next/image";
import fs from "node:fs";
import path from "node:path";
import { Html, metaFor } from "@/components/article";
import { Breadcrumbs, CtaBand, JsonLd } from "@/components/blocks";
import { getPage } from "@/lib/content";

const page = getPage("/gallery/");
export const metadata = metaFor(page);

function photos() {
  const biz = fs.readdirSync(path.join(process.cwd(), "public/images/business"))
    .filter((f) => !/storefront/.test(f))
    .map((f) => ({ src: `/images/business/${f}`, alt: f.replace(/\.\w+$/, "").replace(/-/g, " ") }));
  const gal = fs.readdirSync(path.join(process.cwd(), "public/images/gallery")).sort()
    .map((f) => ({ src: `/images/gallery/${f}`, alt: "Car detailed at Pineapple Autospa Houston" }));
  return [...biz, ...gal];
}

export default function Gallery() {
  const list = photos();
  return (
    <>
      <JsonLd data={page.jsonld} />
      <section className="container-x py-12 sm:py-16">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Gallery" }]} />
        <h1 className="h-display">Our work</h1>
        <Html html={page.intro[0]} className="mt-4 max-w-2xl text-[18px] text-ink-2" />
      </section>
      <section className="container-x pb-20">
        <div className="columns-2 gap-3 md:columns-3 lg:columns-4 [&>div]:mb-3">
          {list.map((p, i) => (
            <div key={p.src} className={`relative overflow-hidden rounded-xl ${i % 5 === 0 ? "aspect-[3/4]" : "aspect-[4/3]"}`}>
              <Image src={p.src} alt={p.alt} fill sizes="(min-width:1024px) 25vw, (min-width:768px) 33vw, 50vw" className="object-cover" />
            </div>
          ))}
        </div>
        <div className="prose-pa mt-14 max-w-3xl">
          {page.sections[0]?.blocks.map((b, i) => (b.t === "p" ? <Html key={i} html={b.html} /> : null))}
        </div>
      </section>
      <CtaBand heading="Want results like these?" />
    </>
  );
}
