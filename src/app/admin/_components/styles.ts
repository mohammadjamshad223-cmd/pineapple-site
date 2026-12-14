// Shared Tailwind class strings for the admin panel (site theme tokens: gold, ink, paper, line, muted).
export const input = "w-full min-w-0 rounded-lg border border-line bg-white px-3 py-2.5 text-[16px] text-ink focus:border-gold focus:outline-none";
export const numInput = "w-24 rounded-lg border border-line bg-white px-2.5 py-2 text-[16px] text-ink focus:border-gold focus:outline-none";
export const label = "flex flex-col gap-1 text-[12px] font-semibold tracking-wide text-muted";
export const check = "h-5 w-5 shrink-0 accent-[var(--color-gold)]";
export const card = "mb-4 rounded-xl border border-line bg-white p-4";
export const muted = "text-muted";
export const th = "whitespace-nowrap border-b border-line px-2.5 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-muted";
export const td = "border-b border-line px-2.5 py-2 align-top";
export const link = "font-semibold text-gold-dark hover:underline";
const base = "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-[15px] font-bold transition";
export const btn = {
  primary: `${base} bg-gold text-ink hover:bg-gold-dark`,
  ghost: `${base} border border-line bg-white text-ink hover:border-ink/30`,
  danger: `${base} bg-red-600 text-white hover:bg-red-700`,
};
