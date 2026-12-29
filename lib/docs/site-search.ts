import { PUBLIC_PAGES, SITE_URL } from "../og/resolver";
import { searchServer } from "./search-server";
import { source } from "./docs-source";

import type { SiteSearchResult } from "./search-markdown";

const MAX_RESULTS = 10;
const MAX_SNIPPETS = 3;

/** The site's own pages (home, developing…) whose title or description match. */
async function matchPages(query: string): Promise<SiteSearchResult[]> {
  // Short words ("a", "to") would match nearly every page.
  const words = query
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word.length >= 3);
  const results: SiteSearchResult[] = [];
  for (const page of PUBLIC_PAGES) {
    if (page.pattern.includes("[") || page.pattern === "/newtab") continue;
    const content = await page.load({});
    if (!content) continue;
    const haystack =
      `${page.pattern} ${content.title} ${content.description}`.toLowerCase();
    if (words.some((word) => haystack.includes(word)))
      results.push({
        title: content.title,
        url: new URL(page.pattern, SITE_URL).href,
        snippets: [content.description],
      });
  }
  return results;
}

/** Site pages first, then docs pages, each docs page once with its best snippets. */
export async function searchSite(query: string): Promise<SiteSearchResult[]> {
  const titles = new Map(
    source.getPages().map((page) => [page.url, page.data.title]),
  );
  const docs = new Map<string, SiteSearchResult>();
  for (const hit of await searchServer.search(query)) {
    const path = hit.url.split("#")[0];
    let result = docs.get(path);
    if (!result) {
      result = {
        title: titles.get(path) ?? path,
        url: new URL(path, SITE_URL).href,
        snippets: [],
      };
      docs.set(path, result);
    }
    const text = typeof hit.content === "string" ? hit.content.trim() : "";
    if (
      hit.type !== "page" &&
      text &&
      result.snippets.length < MAX_SNIPPETS &&
      !result.snippets.includes(text)
    )
      result.snippets.push(text);
  }
  return [...(await matchPages(query)), ...docs.values()].slice(0, MAX_RESULTS);
}
