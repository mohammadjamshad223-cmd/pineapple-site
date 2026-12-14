import pages from "@/content/pages.json";

export type Block =
  | { t: "p"; html: string }
  | { t: "ul" | "ol"; items: { html: string; href: string | null }[] }
  | { t: "h3" | "h4"; text: string }
  | { t: "table"; rows: string[][] }
  | { t: "card"; href: string; parts: string[] }
  | { t: "link"; href: string; text: string }
  | { t: "img"; src: string; alt: string }
  | { t: "button"; text: string };

export type PageContent = {
  path: string;
  title: string;
  description: string;
  jsonld: unknown[];
  breadcrumb: string[] | null;
  eyebrow: string | null;
  h1: string | null;
  intro: string[];
  intro_extra?: Block[];
  images: { src: string; alt: string }[];
  sections: { h: string | null; blocks: Block[] }[];
  faqs: { q: string; a: string }[];
  related: { href: string; kind: string; label: string }[];
  cta: { heading: string; text: string } | null;
};

const all = pages as unknown as PageContent[];
const byPath = new Map(all.map((p) => [p.path, p]));

export function getPage(path: string): PageContent {
  const p = byPath.get(path);
  if (!p) throw new Error(`No content for ${path}`);
  return p;
}

export function pagesUnder(prefix: string): PageContent[] {
  return all.filter((p) => p.path.startsWith(prefix) && p.path !== prefix);
}

export function slugOf(path: string) {
  return path.split("/").filter(Boolean).pop()!;
}

export function allPaths() {
  return all.map((p) => p.path);
}

/** Resource index cards keep the old site's titles + one-line summaries. */
export function resourceSummaries() {
  const idx = getPage("/resources/");
  return (idx.intro_extra ?? [])
    .filter((b): b is Extract<Block, { t: "card" }> => b.t === "card")
    .map((b) => ({ href: b.href, title: b.parts[0], summary: b.parts[1] ?? "" }));
}
