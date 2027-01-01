import type { MetadataRoute } from "next";
import { isDocsPath } from "../i18n/i18n";
import { normalizePagePath, PUBLIC_PAGES, SITE_URL } from "../og/resolver";

/**
 * List public pages on the given origin (the domain being visited, or the
 * canonical host) and omit aliases and utility routes.
 */
export function buildSitemap(
  documentationPaths: readonly string[],
  origin: string = SITE_URL,
): MetadataRoute.Sitemap {
  const entries = new Map<string, MetadataRoute.Sitemap[number]>();

  for (const { pattern, href, sitemap: options } of PUBLIC_PAGES) {
    if (!options || pattern.includes("[")) continue;
    const url = new URL(href ?? pattern, origin).href;
    entries.set(url, { url, ...options });
  }

  for (const pathname of [...documentationPaths].sort()) {
    const path = normalizePagePath(pathname);
    if (!path || !isDocsPath(path)) continue;
    const url = new URL(path, origin).href;
    entries.set(url, { url, changeFrequency: "monthly", priority: 0.4 });
  }

  return [...entries.values()];
}
