import {
  NextResponse,
  type NextFetchEvent,
  type NextRequest,
} from "next/server";
import { createI18nMiddleware } from "fumadocs-core/i18n/middleware";
import { docsHostRedirect } from "./lib/docs/docs-host";
import { i18n } from "./lib/i18n/i18n";
import { languageRedirect } from "./lib/i18n/language-paths";
import {
  htmlToMarkdown,
  prefersMarkdown,
  readHtml,
} from "./lib/discovery/markdown";
import {
  AGENT_LINK_HEADER,
  withAgentFrontMatter,
} from "./lib/discovery/agent-discovery";

// Fumadocs i18n: serves /docs as English and /th/docs as Thai, and sends
// /en/docs back to /docs.
const docsI18n = createI18nMiddleware(i18n);
const DOCS_PATH = new RegExp(
  `^/(?:(?:${i18n.languages.join("|")})/)?docs(?:/|$)`,
);

export async function proxy(request: NextRequest, event?: NextFetchEvent) {
  if (DOCS_PATH.test(request.nextUrl.pathname))
    return (
      ((await docsI18n(request, event ?? ({} as NextFetchEvent))) as
        Response | null | undefined) ?? NextResponse.next()
    );

  // docs.yuki.in.th (docs. in front of any domain) opens the docs.
  const docs = docsHostRedirect(
    request.headers.get("x-forwarded-host") ?? request.headers.get("host"),
    request.nextUrl.pathname,
    request.nextUrl.search,
  );
  if (docs) return NextResponse.redirect(new URL(docs, request.url));

  // /th, /en/profile, /th/birthday…: the page, in that language.
  const localized = languageRedirect(
    request.nextUrl.pathname,
    request.nextUrl.search,
  );
  if (localized) return NextResponse.redirect(new URL(localized, request.url));

  const next = () => {
    const response = NextResponse.next();
    response.headers.set("Vary", "Accept");
    // RFC 8288: point agents at the API catalog and its docs.
    response.headers.set("Link", AGENT_LINK_HEADER);
    return response;
  };

  if (
    !["GET", "HEAD"].includes(request.method) ||
    request.headers.has("rsc") ||
    request.headers.has("next-router-prefetch") ||
    request.nextUrl.searchParams.has("_rsc") ||
    !prefersMarkdown(request.headers.get("accept"))
  )
    return next();

  try {
    // Request the same public page as HTML. The explicit Accept header prevents recursion.
    // Do not forward router, conditional-cache, or user-supplied internal headers.
    const source = await fetch(request.url, {
      headers: { Accept: "text/html" },
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
    if (
      !source.ok ||
      !source.headers.get("content-type")?.includes("text/html")
    ) {
      await source.body?.cancel();
      return next();
    }
    const publicUrl = request.nextUrl.clone();
    publicUrl.host = request.headers.get("host") ?? publicUrl.host;
    // The same agent search advertisement as the HTML <meta> tags.
    const markdown = withAgentFrontMatter(
      htmlToMarkdown(await readHtml(source), publicUrl.href),
    );
    const headers = new Headers({
      "Content-Type": "text/markdown; charset=utf-8",
      // Keep negotiated responses out of shared caches that may ignore custom Vary values.
      "Cache-Control": "private, no-store",
      Vary: [
        ...new Set([
          ...(source.headers.get("vary") ?? "")
            .split(",")
            .map((value) => value.trim())
            .filter(Boolean),
          "Accept",
        ]),
      ].join(", "),
      "X-Content-Type-Options": "nosniff",
      Link: AGENT_LINK_HEADER,
    });
    for (const name of [
      "content-language",
      "content-security-policy",
      "strict-transport-security",
      "x-frame-options",
      "referrer-policy",
      "permissions-policy",
    ]) {
      const value = source.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new NextResponse(request.method === "HEAD" ? null : markdown, {
      headers,
    });
  } catch {
    // If conversion is unavailable, preserve the page rather than failing browser navigation.
    return next();
  }
}

export const config = {
  matcher: [
    "/",
    "/newtab",
    "/docs",
    "/docs/:path*",
    "/:lang(en|th)",
    "/:lang(en|th)/:page",
    "/:lang(en|th)/blog/:slug",
    "/:lang(en|th)/docs",
    "/:lang(en|th)/docs/:path*",
  ],
};
