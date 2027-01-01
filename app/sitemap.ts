import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { requestOrigin } from "../lib/discovery/domain";
import { source } from "../lib/docs/docs-source";
import { i18n } from "../lib/i18n/i18n";
import { buildSitemap } from "../lib/discovery/sitemap-entries";
import { listPostSlugs } from "../lib/cms/cms";

/**
 * /blog, /collections and each post; posts are left out (not failing the
 * sitemap) if the CMS is unreachable.
 */
async function cmsEntries(origin: string): Promise<MetadataRoute.Sitemap> {
  const posts = await listPostSlugs().catch((error) => {
    console.error("sitemap: could not list blog posts", error);
    return [];
  });
  return [
    {
      url: new URL("/blog", origin).href,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: new URL("/collections", origin).href,
      changeFrequency: "weekly",
      priority: 0.5,
    },
    ...posts.map((post) => ({
      url: new URL(`/blog/${post.slug}`, origin).href,
      lastModified: post.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
  ];
}

/**
 * Untranslated docs pages are served in every language from the English file;
 * only list a page's /th/docs URL once it has its own `page.th.mdx`.
 */
function hasOwnFile(page: { path: string; locale?: string }) {
  return (
    !page.locale ||
    page.locale === i18n.defaultLanguage ||
    page.path.includes(`.${page.locale}.`)
  );
}

// Next.js serializes this metadata route to /sitemap.xml. Reading the request
// headers renders it per request, so its URLs use the domain being visited.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = requestOrigin(await headers());
  return [
    ...buildSitemap(
      source
        .getPages()
        .filter(hasOwnFile)
        .map((page) => page.url),
      origin,
    ),
    ...(await cmsEntries(origin)),
  ];
}
