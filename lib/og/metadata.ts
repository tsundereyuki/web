import type { Metadata } from "next";
import { resolvePageContent, SITE_NAME, SITE_URL } from "./resolver";

export function getOGImageUrl(path: string): string {
  const url = new URL("/internal/og", SITE_URL);
  url.searchParams.set("path", path);
  return url.href;
}

/** Static share image used for Open Graph, Twitter and Discord embeds. */
export const OG_IMAGE = {
  path: "/og.png",
  width: 1920,
  height: 1030,
} as const;

export async function generatePageMetadata(
  pathname: string,
): Promise<Metadata> {
  const { href, content } = await resolvePageContent(pathname);
  const image = {
    url: new URL(OG_IMAGE.path, SITE_URL).href,
    width: OG_IMAGE.width,
    height: OG_IMAGE.height,
    type: "image/png",
    alt: `${content.title} — ${content.description}`,
  };
  return {
    title: content.title,
    description: content.description,
    alternates: { canonical: new URL(href, SITE_URL).href },
    openGraph: {
      title: content.title,
      description: content.description,
      type: content.type ?? "website",
      siteName: SITE_NAME,
      url: new URL(href, SITE_URL).href,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: content.title,
      description: content.description,
      images: [{ url: image.url, alt: image.alt }],
    },
  };
}
