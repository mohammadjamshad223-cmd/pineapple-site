import Link from "next/link";
import { Calendar, Clock, Phone, Pin } from "./icons";
import { HOURS, LOCATIONS, PHONE } from "@/lib/site";

export function LocationAside({ path }: { path: string }) {
  const l = LOCATIONS.find((x) => x.page === path)!;
  return (
    <div className="card p-6">
      <p className="text-lg font-extrabold">Pineapple Autospa {l.name}</p>
      <p className="mt-3 flex gap-2 text-[15px]"><Pin className="mt-0.5 h-4 w-4 shrink-0" />{l.street}, {l.city} {l.zip}</p>
      <div className="mt-3 flex gap-2 text-[15px]"><Clock className="mt-0.5 h-4 w-4 shrink-0" />
        <ul>{HOURS.map((h) => <li key={h.days}>{h.days}: {h.time}</li>)}</ul>
      </div>
      <div className="mt-6 grid gap-2">
        <Link href={`/book/?location=${l.id}`} className="btn-primary"><Calendar /> Book at {l.name}</Link>
        <a href={l.directions} target="_blank" rel="noopener" className="btn-ghost">Get directions</a>
        <a href={PHONE.href} className="btn-ghost"><Phone /> {PHONE.label}</a>
      </div>
    </div>
  );
}
