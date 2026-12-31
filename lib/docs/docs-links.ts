import type { source } from "./docs-source";

type Source = Pick<typeof source, "resolveHref">;
type Page = Parameters<Source["resolveHref"]>[1];

/**
 * The URL a link in a docs page leads to. `./getting-started.mdx` names a
 * file, which Fumadocs resolves; `./introduction` leaves out the extension, so
 * it's looked up as a page and then as a folder's index, in the page's
 * language. Anything else (and a target that doesn't exist) is left as it is.
 */
export function resolveDocsHref(
  source: Source,
  page: Page,
  href: string,
): string {
  const exact = source.resolveHref(href, page);
  const match = href.match(/^(\.{1,2}\/[^?#]*?)\/?([?#].*)?$/);
  if (exact !== href || !match) return exact;
  const [, path, suffix = ""] = match;
  for (const file of [`${path}.mdx`, `${path}/index.mdx`]) {
    const url = source.resolveHref(file, page);
    if (url !== file) return url + suffix;
  }
  return href;
}
