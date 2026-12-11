import type { MetadataRoute } from "next";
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

// Next.js serializes this metadata route to /sitemap.xml and caches it at build time.
export default function sitemap(): MetadataRoute.Sitemap {
  return buildSitemap(
    source
      .getPages()
      .filter(hasOwnFile)
      .map((page) => page.url),
  );
}
