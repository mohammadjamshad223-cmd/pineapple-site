import Link from "next/link";
import { Logo } from "./logo";
import { EMAIL, HOURS_SHORT, LOCATIONS, PHONE, SERVICE_PAGES, SOCIAL } from "@/lib/site";
import { pagesUnder } from "@/lib/content";

export function Footer() {
  const areas = pagesUnder("/areas/").map((p) => ({ href: p.path, label: (p.h1 ?? p.title).replace(/^Hand Car Wash & Auto Detailing in /, "") }));
  return (
    <footer className="bg-night pb-28 text-white/70 md:pb-0">
      <div className="container-x grid gap-10 py-16 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-5 max-w-xs text-[15px] leading-relaxed">Hand car wash, detailing, ceramic coating and tint at two Houston shops. {HOURS_SHORT}.</p>
          <div className="mt-5 space-y-1.5 text-[15px]">
            <a href={PHONE.href} className="block font-semibold text-white">{PHONE.label}</a>
            <a href={`mailto:${EMAIL}`} className="block">{EMAIL}</a>
            <a href={SOCIAL.facebook} className="block">Facebook</a>
          </div>
        </div>
        <FooterCol title="Services" links={[{ href: "/services/", label: "All services & prices" }, ...SERVICE_PAGES, { href: "/specials/polish-ceramic-coating-special/", label: "Polish + Coating Special" }]} />
        <FooterCol title="Company" links={[{ href: "/memberships/", label: "Memberships" }, { href: "/about/", label: "About us" }, { href: "/gallery/", label: "Gallery" }, { href: "/resources/", label: "Car care guides" }, { href: "/contact/", label: "Contact" }, ...LOCATIONS.map((l) => ({ href: l.page, label: `${l.name} — ${l.street}` }))]} />
        <FooterCol title="Areas we serve" links={areas} />
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-2 py-6 text-[13px] sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} Pineapple Autospa. Houston, TX.</p>
          <p>Secure online payments by Stripe.</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <p className="mb-4 text-[13px] font-bold uppercase tracking-[0.16em] text-white">{title}</p>
      <ul className="space-y-2 text-[14px]">
        {links.map((l) => (
          <li key={l.href}><Link href={l.href} className="hover:text-white">{l.label}</Link></li>
        ))}
      </ul>
    </div>
  );
}
