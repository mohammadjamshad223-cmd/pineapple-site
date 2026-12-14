import { notFound } from "next/navigation";
import { ArticlePage, BookAside, metaFor } from "@/components/article";
import { LocationAside } from "@/components/location-aside";
import { getPage, pagesUnder, slugOf } from "@/lib/content";

/** Builds a static route for every old-site page under a prefix, e.g. "/services/". Same URLs as before. */
export function contentRoute(prefix: string) {
  const pages = pagesUnder(prefix);
  return {
    dynamicParams: false,
    generateStaticParams: () => pages.map((p) => ({ slug: slugOf(p.path) })),
    generateMetadata: async ({ params }: { params: Promise<{ slug: string }> }) => {
      const { slug } = await params;
      return metaFor(getPage(`${prefix}${slug}/`));
    },
    Page: async function Page({ params }: { params: Promise<{ slug: string }> }) {
      const { slug } = await params;
      const p = pages.find((x) => slugOf(x.path) === slug);
      if (!p) notFound();
      const aside = prefix === "/locations/" ? <LocationAside path={p.path} /> : <BookAside />;
      return <ArticlePage p={p} aside={aside} />;
    },
  };
}
