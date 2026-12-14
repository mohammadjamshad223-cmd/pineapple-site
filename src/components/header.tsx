"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./logo";
import { Close, Menu, Phone } from "./icons";
import { NAV, PHONE, SERVICE_PAGES } from "@/lib/site";

export function Header() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/90 backdrop-blur">
      <div className="container-x flex h-[68px] items-center justify-between gap-4">
        <Logo />
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={`text-[15px] font-semibold hover:text-ink ${path?.startsWith(n.href) ? "text-ink" : "text-ink-2"}`}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <a href={PHONE.href} className="hidden items-center gap-2 rounded-full px-3 py-2 text-[15px] font-semibold text-ink md:flex">
            <Phone /> {PHONE.label}
          </a>
          <Link href="/book/" className="btn-primary px-5 py-2.5 text-[14px]">Book now</Link>
          <button onClick={() => setOpen((o) => !o)} className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white lg:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}>
            {open ? <Close /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <div className="fixed inset-x-0 bottom-0 top-[68px] z-40 overflow-y-auto bg-paper lg:hidden">
          <nav className="container-x py-6" aria-label="Mobile">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="block border-b border-line py-4 text-xl font-bold">{n.label}</Link>
            ))}
            <p className="eyebrow mt-8 mb-3">Services</p>
            <div className="grid grid-cols-1 gap-1">
              {SERVICE_PAGES.map((s) => (
                <Link key={s.href} href={s.href} className="py-2 text-[16px] font-medium text-ink-2">{s.label}</Link>
              ))}
            </div>
            <Link href="/contact/" className="mt-6 block py-2 text-[16px] font-medium text-ink-2">Contact</Link>
          </nav>
        </div>
      )}
    </header>
  );
}
