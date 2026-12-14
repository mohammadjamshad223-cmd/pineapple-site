import Link from "next/link";
import type { AdminUser } from "@/server/admin-auth";
import { statusText } from "../_lib/format";
import type { Flash as FlashMsg } from "../_lib/session";
import { Flash } from "./client";

export const ADMIN_PAGES: [string, string][] = [
  ["bookings", "Bookings"],
  ["members", "Members"],
  ["schedule", "Hours & capacity"],
  ["prices", "Services & prices"],
  ["report", "Upsell report"],
  ["settings", "Settings"],
];

const COLORS: Record<string, string> = {
  active: "#16a34a", past_due: "#dc2626",
  confirmed: "#16a34a", pending: "#ca8a04", completed: "#2563eb",
  no_show: "#dc2626", cancelled: "#71717a", canceled: "#71717a", expired: "#71717a",
};

export function Badge({ status }: { status: string }) {
  const c = COLORS[status] ?? "#71717a";
  return (
    <span className="inline-block rounded-full border px-2 py-px align-middle text-[12px] font-semibold whitespace-nowrap capitalize" style={{ background: `${c}1a`, color: c, borderColor: `${c}55` }}>
      {statusText(status)}
    </span>
  );
}

export function Shell({ user, page, flash, children }: { user: AdminUser; page: string; flash: FlashMsg | null; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 pt-3">
          <Link href="/admin/?p=bookings" className="font-extrabold text-ink">🍍 Pineapple Admin</Link>
          <span className="truncate text-[13px] text-muted">
            {user.name} · <a href="/admin/?p=logout" className="font-semibold text-gold-dark">Log out</a>
          </span>
        </div>
        <nav aria-label="Admin" className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 py-2 [scrollbar-width:none]">
          {ADMIN_PAGES.map(([p, label]) => {
            const on = p === page;
            return (
              <Link key={p} href={`/admin/?p=${p}`} aria-current={on ? "page" : undefined}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-[14px] font-semibold whitespace-nowrap ${on ? "bg-ink text-white" : "text-ink-2 hover:bg-paper"}`}>
                {label}
              </Link>
            );
          })}
        </nav>
      </header>
      <div className="mx-auto max-w-6xl px-4 pt-5 pb-16">
        {flash && <Flash message={flash.m} kind={flash.k} />}
        {children}
      </div>
    </div>
  );
}

export function Warn({ children }: { children: React.ReactNode }) {
  return <div className="mb-4 rounded-xl border border-amber-500/40 bg-amber-50 px-4 py-3 text-[15px] text-amber-900">{children}</div>;
}

export function H1({ children }: { children: React.ReactNode }) {
  return <h1 className="mb-4 text-2xl font-extrabold tracking-tight">{children}</h1>;
}
export function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-7 mb-2.5 text-lg font-bold">{children}</h2>;
}
export function Back({ href, children }: { href: string; children: React.ReactNode }) {
  return <p className="mb-3"><Link href={href} className="font-semibold text-gold-dark">← {children}</Link></p>;
}
