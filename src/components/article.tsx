import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { Arrow } from "./icons";
import { BookButtons, Breadcrumbs, CtaBand, Faqs, JsonLd, TrustRow } from "./blocks";
import type { Block, PageContent } from "@/lib/content";
import { PHONE } from "@/lib/site";

export function metaFor(p: PageContent): Metadata {
  return { title: p.title, description: p.description, alternates: { canonical: p.path }, openGraph: { title: p.title, description: p.description, url: p.path, images: p.images[0] ? [p.images[0].src] : undefined } };
}

export function crumbsFor(p: PageContent) {
  const segs = p.path.split("/").filter(Boolean);
  const labels = p.breadcrumb ?? ["Home", ...segs];
  return labels.map((label, i) => ({ label, href: i < labels.length - 1 ? "/" + segs.slice(0, i).join("/") + (i ? "/" : "") : undefined }));
}

export function Html({ html, as: As = "p", className }: { html: string; as?: "p" | "span" | "div"; className?: string }) {
  return <As className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

function BlockView({ b }: { b: Block }) {
  switch (b.t) {
    case "p":
      return <Html html={b.html} />;
    case "h3":
    case "h4":
      return <h3>{b.text}</h3>;
    case "ul":
    case "ol": {
      const List = b.t;
      return (
        <List className={b.t === "ol" ? "list-none [counter-reset:s]" : ""}>
          {b.items.map((it, i) => (
            <li key={i} className={`relative pl-7 ${b.t === "ol" ? "[counter-increment:s] before:absolute before:left-0 before:top-0.5 before:grid before:h-5 before:w-5 before:place-items-center before:rounded-full before:bg-gold before:text-[11px] before:font-bold before:text-black before:content-[counter(s)]" : "before:absolute before:left-1.5 before:top-[0.6em] before:h-2 before:w-2 before:rounded-full before:bg-gold"}`}>
              <span dangerouslySetInnerHTML={{ __html: it.html }} />
            </li>
          ))}
        </List>
      );
    }
    case "table":
      return (
        <div className="mb-6 overflow-x-auto rounded-xl border border-line bg-white">
          <table className="w-full text-left text-[15px]">
            <thead className="bg-paper">
              <tr>{b.rows[0].map((c, i) => <th key={i} className="px-4 py-3 font-bold text-ink">{c}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-line">
              {b.rows.slice(1).map((r, i) => (
                <tr key={i}>{r.map((c, j) => <td key={j} className="px-4 py-3 align-top">{c}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "card":
      return (
        <Link href={b.href} className="not-prose mb-2 flex items-center justify-between rounded-xl border border-line bg-white px-4 py-3 font-semibold text-ink no-underline hover:border-ink/40">
          <span>{b.parts[b.parts.length - 1].replace(/\s*→$/, "")}</span><Arrow />
        </Link>
      );
    case "link":
      if (!b.href.startsWith("/")) return null;
      return <p><Link href={b.href}>{b.text.replace(/\s*→$/, "")}</Link></p>;
    default:
      return null;
  }
}

export function ArticlePage({ p, aside, beforeBody }: { p: PageContent; aside?: React.ReactNode; beforeBody?: React.ReactNode }) {
  const [hero, ...rest] = p.images;
  return (
    <>
      <JsonLd data={p.jsonld} />
      <section className="border-b border-line">
        <div className={`container-x grid gap-10 py-12 sm:py-16 ${hero ? "lg:grid-cols-[1.1fr_1fr] lg:items-center" : ""}`}>
          <div>
            <Breadcrumbs items={crumbsFor(p)} />
            {p.eyebrow && <p className="eyebrow mb-3">{p.eyebrow}</p>}
            <h1 className="h-display">{p.h1}</h1>
            {p.intro.map((h, i) => <Html key={i} html={h} className="mt-5 max-w-2xl text-[18px] leading-relaxed text-ink-2" />)}
            <div className="mt-8"><BookButtons /></div>
            <div className="mt-6"><TrustRow /></div>
          </div>
          {hero && (
            <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)]">
              <Image src={hero.src} alt={hero.alt} fill priority sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" />
            </div>
          )}
        </div>
      </section>
      {beforeBody}
      <section className="py-14">
        <div className={`container-x grid gap-12 ${aside ? "lg:grid-cols-[1fr_320px]" : ""}`}>
          <div className="max-w-3xl">
            {p.sections.map((s, i) => (
              <div key={i} className="prose-pa mb-10">
                {s.h && <h2 className="mb-4 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{s.h}</h2>}
                {s.blocks.map((b, j) => <BlockView key={j} b={b} />)}
                {i === 0 && rest.length > 0 && (
                  <div className="not-prose mt-8 grid grid-cols-2 gap-3">
                    {rest.slice(0, 4).map((im) => (
                      <div key={im.src} className="relative aspect-[4/3] overflow-hidden rounded-xl">
                        <Image src={im.src} alt={im.alt} fill sizes="(min-width:768px) 380px, 50vw" className="object-cover" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          {aside && <aside className="lg:sticky lg:top-24 lg:self-start">{aside}</aside>}
        </div>
      </section>
      <Faqs items={p.faqs} />
      {p.related.length > 0 && (
        <section className="pb-16">
          <div className="container-x">
            <h2 className="mb-6 text-2xl font-extrabold">Keep exploring</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {p.related.map((r) => (
                <Link key={r.href} href={r.href} className="card group flex flex-col p-5 hover:border-ink/30">
                  {r.kind && <span className="eyebrow mb-2">{r.kind}</span>}
                  <span className="flex-1 text-[16px] font-bold">{r.label}</span>
                  <Arrow className="mt-4 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
      <CtaBand text={p.cta?.text || undefined} />
    </>
  );
}

export function BookAside({ title = "Book in about a minute", text = "Pick a time online and pay a small deposit — the rest is paid at your appointment." }: { title?: string; text?: string }) {
  return (
    <div className="card p-6">
      <p className="text-lg font-extrabold">{title}</p>
      <p className="mt-2 text-[15px] text-muted">{text}</p>
      <div className="mt-5 grid gap-2">
        <Link href="/book/" className="btn-primary">Book now</Link>
        <a href={PHONE.href} className="btn-ghost">Call or text {PHONE.label}</a>
      </div>
    </div>
  );
}
