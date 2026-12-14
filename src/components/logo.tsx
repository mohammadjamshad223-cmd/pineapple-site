import Link from "next/link";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="Pineapple Autospa home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/mark-orange.svg" alt="" width={22} height={42} className="h-9 w-auto" />
      <span className="leading-none">
        <span className={`block text-[19px] font-extrabold tracking-tight ${light ? "text-white" : "text-ink"}`}>PINEAPPLE</span>
        <span className="mt-0.5 block text-[10px] font-bold tracking-[0.42em] text-gold-dark">AUTOSPA</span>
      </span>
    </Link>
  );
}
