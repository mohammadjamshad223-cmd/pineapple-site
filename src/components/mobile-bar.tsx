"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, Phone } from "./icons";
import { PHONE } from "@/lib/site";

/** Always-visible Call + Book bar on phones (hidden inside the booking flow itself). */
export function MobileBar() {
  const path = usePathname();
  if (path?.startsWith("/book")) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
      <div className="grid grid-cols-[1fr_1.6fr] gap-2">
        <a href={PHONE.href} className="btn-ghost py-3"><Phone /> Call</a>
        <Link href="/book/" className="btn-primary py-3"><Calendar /> Book now</Link>
      </div>
    </div>
  );
}
