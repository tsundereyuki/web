import type { Metadata } from "next";
import { generatePageMetadata } from "../../lib/og/metadata";
import { SITE_URL } from "../../lib/og/resolver";
import { findMorePage, morePageHref } from "../../lib/more/more-pages";

// Kept apart from more-view.tsx so the root page can read the metadata
// without pulling the More views' client code into every tab's bundle.

type PageParam = string | string[] | undefined;

export async function generateMoreMetadata(
  param: PageParam,
): Promise<Metadata> {
  const metadata = await generatePageMetadata("/more");
  const page = findMorePage(param);
  if (!page) return metadata;
  // Each view keeps its own title, description and canonical ?page address.
  const title = `/yuki/${page.id}`;
  const url = new URL(morePageHref(page.id), SITE_URL).href;
  return {
    ...metadata,
    title,
    description: page.meta,
    alternates: { canonical: url },
    openGraph: { ...metadata.openGraph, title, description: page.meta, url },
    twitter: { ...metadata.twitter, title, description: page.meta },
  };
}
