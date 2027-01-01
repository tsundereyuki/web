import { checkHost } from "../discovery/domain";
import { docsHome, i18n } from "../i18n/i18n";

const LANGUAGE_HOME = new RegExp(`^/(${i18n.languages.join("|")})/?$`, "i");

/**
 * The site's own host behind a docs one: docs.yuki.in.th → yuki.in.th. Null
 * for any other host, including a domain that is itself named docs (docs.com).
 */
export function siteHost(host: string | null | undefined): string | null {
  const parent = checkHost(host)?.match(/^docs\.(.+)$/)?.[1];
  if (!parent) return null;
  return parent.includes(".") || /^localhost(?::|$)/.test(parent)
    ? parent
    : null;
}

/**
 * Where a docs. address opens: / and /en lead to /docs, /th to /th/docs. Null
 * for other hosts, for the site's tabs (/?tab=…), and for any deeper path.
 */
export function docsHostRedirect(
  host: string | null | undefined,
  pathname: string,
  search = "",
): string | null {
  if (!siteHost(host)) return null;
  if (pathname === "/")
    return new URLSearchParams(search).has("tab")
      ? null
      : `${docsHome(i18n.defaultLanguage)}${search}`;
  const language = pathname.match(LANGUAGE_HOME)?.[1].toLowerCase();
  return language ? `${docsHome(language)}${search}` : null;
}

/**
 * A link from the docs to a page of the site. On a docs. address it names the
 * site's own domain, since / there opens the docs again.
 */
export function siteHref(
  path: string,
  { host, protocol }: Pick<Location, "host" | "protocol">,
): string {
  const site = siteHost(host);
  return site ? `${protocol}//${site}${path}` : path;
}

/**
 * Marks <html data-docs-host> on a docs. address, by siteHost's rule, before
 * anything is painted: the prebuilt docs hide "Back to site" there (docs.css).
 */
export const docsHostScript = `(function(){if(/^docs\\.(.+\\..+|localhost)$/i.test(location.hostname))document.documentElement.dataset.docsHost=""})();`;
