import Image from "next/image";
import Link from "next/link";
import { Arrow, Calendar, Check, Clock, Phone, Pin, Star } from "./icons";
import { GOOGLE_RATING, HOURS_SHORT, LOCATIONS, PHONE, REVIEWS } from "@/lib/site";

export function JsonLd({ data }: { data: unknown[] }) {
  return (
    <>
      {data.map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d).replace(/</g, "\\u003c") }} />
      ))}
    </>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-5 text-[13px] text-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden>/</span>}
            {it.href ? <Link href={it.href} className="hover:text-ink">{it.label}</Link> : <span className="text-ink-2">{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function BookButtons({ dark = false, label = "Book now", href = "/book/" }: { dark?: boolean; label?: string; href?: string }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Link href={href} className="btn-primary px-7"><Calendar /> {label}</Link>
      <a href={PHONE.href} className={dark ? "btn-ghost-light" : "btn-ghost"}><Phone /> Call or text {PHONE.label}</a>
    </div>
  );
}

export function RatingPill({ dark = false }: { dark?: boolean }) {
  return (
    <div className={`inline-flex items-center gap-2 text-[14px] font-semibold ${dark ? "text-white" : "text-ink"}`}>
      <span className="flex text-gold">{[0, 1, 2, 3, 4].map((i) => <Star key={i} />)}</span>
      {GOOGLE_RATING} on Google
    </div>
  );
}

export function Reviews() {
  return (
    <section className="bg-white py-20">
      <div className="container-x">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow mb-3">Google reviews</p>
            <h2 className="h-section">What Houston drivers say</h2>
          </div>
          <RatingPill />
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {REVIEWS.map((r) => (
            <figure key={r.name} className="card flex flex-col p-6">
              <span className="flex text-gold">{[0, 1, 2, 3, 4].map((i) => <Star key={i} />)}</span>
              <blockquote className="mt-4 flex-1 text-[16px] leading-relaxed text-ink-2">“{r.text}”</blockquote>
              <figcaption className="mt-5 text-[14px] font-bold">{r.name}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

export function LocationCards({ heading = true }: { heading?: boolean }) {
  return (
    <section className="py-20">
      <div className="container-x">
        {heading && (
          <div className="mb-10">
            <p className="eyebrow mb-3">Two Houston shops</p>
            <h2 className="h-section">Pull in, or book ahead</h2>
            <p className="mt-3 flex items-center gap-2 text-[16px] text-muted"><Clock /> {HOURS_SHORT}. Walk-ins welcome.</p>
          </div>
        )}
        <div className="grid gap-6 md:grid-cols-2">
          {LOCATIONS.map((l) => (
            <article key={l.id} className="card overflow-hidden">
              <div className="relative aspect-[16/9]">
                <Image src={l.image} alt={`Pineapple Autospa ${l.name} storefront`} fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />
              </div>
              <div className="p-6">
                <h3 className="text-2xl font-extrabold">{l.name}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-[15px] text-ink-2"><Pin /> {l.street}, {l.city} {l.zip}</p>
                <p className="mt-3 text-[15px] text-muted">{l.blurb}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link href={`/book/?location=${l.id}`} className="btn-primary py-2.5 text-[14px]">Book at {l.name}</Link>
                  <a href={l.directions} className="btn-ghost py-2.5 text-[14px]" target="_blank" rel="noopener">Directions</a>
                  <Link href={l.page} className="btn py-2.5 text-[14px] text-ink-2 hover:text-ink">Shop details <Arrow /></Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Faqs({ items, title = "Frequently asked questions" }: { items: { q: string; a: string }[]; title?: string }) {
  if (!items.length) return null;
  return (
    <section className="py-16">
      <div className="container-x max-w-3xl">
        <h2 className="h-section mb-8">{title}</h2>
        <div className="divide-y divide-line border-y border-line">
          {items.map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-bold">
                {f.q}
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line text-lg transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-[16px] leading-relaxed text-ink-2">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CtaBand({ heading = "Ready when you are", text = "Book online in about a minute, or just pull in — walk-ins welcome at both shops.", href, label }: { heading?: string; text?: string; href?: string; label?: string }) {
  return (
    <section className="bg-night py-20 text-white">
      <div className="container-x flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
        <div className="max-w-xl">
          <h2 className="h-section">{heading}</h2>
          <p className="mt-3 text-[17px] text-white/70">{text}</p>
        </div>
        <BookButtons dark href={href} label={label} />
      </div>
    </section>
  );
}

export function TrustRow({ dark = false }: { dark?: boolean }) {
  const c = dark ? "text-white/80" : "text-ink-2";
  return (
    <ul className={`flex flex-wrap gap-x-6 gap-y-2 text-[14px] font-medium ${c}`}>
      {["100% hand wash — no brushes", "Walk-ins welcome", "Open 7 days"].map((t) => (
        <li key={t} className="flex items-center gap-1.5"><Check className="h-4 w-4 text-gold" /> {t}</li>
      ))}
    </ul>
  );
}
