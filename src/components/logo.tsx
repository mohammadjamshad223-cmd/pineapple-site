import Link from "next/link";

/** Official Pineapple Autospa logo (vector, from the brand PDF). Side-by-side lockup for headers. */
export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center" aria-label="Pineapple Autospa home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={light ? "/brand/logo-horizontal-orange.svg" : "/brand/logo-horizontal-black.svg"} alt="Pineapple Autospa" width={152} height={40} className="h-10 w-auto" />
    </Link>
  );
}
