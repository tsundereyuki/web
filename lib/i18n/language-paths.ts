import type { Language } from "../site-settings";

/** The site's pages by their short name, as /en/<name> or /th/<name> open them. */
const PAGES: Record<string, string> = {
  "": "/",
  profile: "/?tab=profile",
  dev: "/?tab=dev",
  developing: "/?tab=dev",
  more: "/?tab=more",
  newyear: "/?tab=more&page=newyear",
  ny: "/?tab=more&page=newyear",
  birthday: "/?tab=more&page=birthday",
  ask: "/?tab=more&page=ask",
  socials: "/?tab=more&page=socials",
  blog: "/blog",
};

const PATH = /^\/(en|th)(?:\/([a-z-]*))?\/?$/i;
/** /th/blog/<slug>: a post in that language. */
const POST_PATH = /^\/(en|th)(\/blog\/[a-z0-9][a-z0-9-]*)\/?$/i;

/**
 * Where /th, /en/profile, /th/birthday… lead: the page itself, with the
 * language in the hash (#th), which the site applies for the visit. Other
 * query parameters are kept. Null for anything else (docs have their own).
 */
export function languageRedirect(pathname: string, search = ""): string | null {
  const post = pathname.match(POST_PATH);
  if (post) return `${post[2]}${search}#${post[1].toLowerCase()}`;
  const match = pathname.match(PATH);
  if (!match) return null;
  const language = match[1].toLowerCase() as Language;
  const page = (match[2] ?? "").toLowerCase();
  if (!Object.hasOwn(PAGES, page)) return null;
  const url = new URL(PAGES[page], "https://site.invalid");
  for (const [key, value] of new URLSearchParams(search))
    if (!url.searchParams.has(key)) url.searchParams.set(key, value);
  return `${url.pathname}${url.search}#${language}`;
}
