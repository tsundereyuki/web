import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { requestOrigin } from "./lib/domain";
import { source } from "./lib/docs-source";
import { i18n } from "./lib/i18n";
import { buildSitemap } from "./lib/sitemap-entries";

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
  return buildSitemap(
    source
      .getPages()
      .filter(hasOwnFile)
      .map((page) => page.url),
    requestOrigin(await headers()),
  );
}
