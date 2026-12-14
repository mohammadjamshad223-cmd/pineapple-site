"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Arrow, Calendar, Close, Phone, Pin } from "./icons";
import { LOCATIONS, PHONE } from "@/lib/site";
import { isAdminPath } from "./site-chrome";

type Sheet = null | "contact" | "directions";

function track(action: string, label?: string) {
  window.gtag?.("event", action, { event_category: "sticky_bar", event_label: label });
}

const Chat = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);

/**
 * Sticky BOOK NOW / Call or Text / Directions bar, on every page and screen size.
 * Phones: full-width bar along the bottom. Larger screens: a floating pill, bottom centre.
 * Hidden inside the booking flow so nothing pulls customers away from checkout, and on the staff admin panel.
 */
export function MobileBar() {
  const path = usePathname();
  const [sheet, setSheet] = useState<Sheet>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => setSheet(null), [path]);
  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSheet(null);
    const onDown = (e: PointerEvent) => ref.current && !ref.current.contains(e.target as Node) && setSheet(null);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [sheet]);

  if (path?.startsWith("/book") || isAdminPath(path)) return null;

  // On a shop's own page, Directions goes straight to that shop.
  const here = LOCATIONS.find((l) => path?.startsWith(l.page));
  const toggle = (s: Exclude<Sheet, null>) => setSheet((cur) => (cur === s ? null : s));

  const btn = "flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full py-3 text-[13px] font-bold transition sm:gap-2 sm:text-[14px] md:px-5";
  const ghost = `${btn} border border-line bg-white text-ink hover:border-ink/30`;
  const option = "flex items-center justify-center gap-2 rounded-xl bg-paper py-4 font-bold hover:bg-gold-soft";

  return (
    <div
      ref={ref}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur md:inset-x-auto md:bottom-5 md:left-1/2 md:-translate-x-1/2 md:rounded-full md:border md:p-2 md:shadow-[0_10px_40px_-10px_rgba(0,0,0,0.35)]"
    >
      {sheet && (
        <div className="absolute inset-x-3 bottom-full mb-2 rounded-2xl border border-line bg-white p-2 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.35)] md:inset-x-0">
          <div className="flex items-center justify-between px-3 pt-1 pb-2">
            <p className="text-[13px] font-bold tracking-wide text-muted uppercase">{sheet === "contact" ? PHONE.label : "Which shop?"}</p>
            <button type="button" onClick={() => setSheet(null)} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full hover:bg-paper">
              <Close className="h-4 w-4" />
            </button>
          </div>
          {sheet === "contact" ? (
            <div className="grid grid-cols-2 gap-2">
              <a href={PHONE.href} onClick={() => track("click_call")} className={option}><Phone /> Call</a>
              <a href={PHONE.sms} onClick={() => track("click_text")} className={option}><Chat /> Text</a>
            </div>
          ) : (
            <div className="grid gap-1">
              {LOCATIONS.map((l) => (
                <a key={l.id} href={l.directions} target="_blank" rel="noopener" onClick={() => track("click_directions", l.id)} className="flex items-center justify-between gap-3 rounded-xl px-3 py-3 hover:bg-paper">
                  <span>
                    <span className="block font-bold">{l.name}</span>
                    <span className="block text-[14px] text-muted">{l.street}</span>
                  </span>
                  <Arrow />
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-[1.1fr_1fr_1.2fr] gap-2 md:flex">
        <button type="button" onClick={() => toggle("contact")} aria-expanded={sheet === "contact"} className={ghost}>
          <Phone /> Call or Text
        </button>
        {here ? (
          <a href={here.directions} target="_blank" rel="noopener" onClick={() => track("click_directions", here.id)} className={ghost}>
            <Pin /> Directions
          </a>
        ) : (
          <button type="button" onClick={() => toggle("directions")} aria-expanded={sheet === "directions"} className={ghost}>
            <Pin /> Directions
          </button>
        )}
        <Link href="/book/" onClick={() => track("click_book")} className={`${btn} bg-gold text-ink hover:bg-gold-dark md:px-7`}>
          <Calendar /> BOOK NOW
        </Link>
      </div>
    </div>
  );
}
