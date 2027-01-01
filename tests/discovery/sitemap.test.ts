import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSitemap } from "../../lib/discovery/sitemap-entries";
import { robotsTxt } from "../../lib/discovery/agent-discovery";
import { generatePageMetadata } from "../../lib/og/metadata";

const origin = "https://yuki.in.th";

test("sitemap, robots, and page canonicals use the serving production host", async () => {
  const entries = buildSitemap(["/docs", "/docs/customization"]);
  assert.deepEqual(
    entries.map(({ url }) => url),
    [
      `${origin}/`,
      `${origin}/?tab=profile`,
      `${origin}/?tab=dev`,
      `${origin}/?tab=more`,
      `${origin}/docs`,
      `${origin}/docs/customization`,
    ],
  );
  assert.match(
    robotsTxt(),
    new RegExp(`^Sitemap: ${origin}/sitemap\\.xml$`, "m"),
  );
  // Tabs of / resolve their metadata from the page key they render.
  const keys: Record<string, string> = {
    [`${origin}/`]: "/",
    [`${origin}/?tab=profile`]: "/profile",
    [`${origin}/?tab=dev`]: "/developing",
    [`${origin}/?tab=more`]: "/more",
  };
  for (const { url } of entries.filter(({ url }) => !url.includes("/docs"))) {
    const metadata = await generatePageMetadata(keys[url]);
    assert.equal(metadata.alternates?.canonical, url);
    assert.equal(metadata.openGraph?.url, url);
  }
});

test("sitemap deduplicates documentation and rejects noncanonical locations", () => {
  const entries = buildSitemap([
    "/docs/customization/",
    "/docs/customization",
    "/docs",
    "https://example.com/docs",
    "//example.com/docs",
    "/docs/../ask",
    "/docs?query=search",
    "/docs#section",
    "/api/search",
    "/newtab",
  ]);
  const urls = entries.map(({ url }) => url);
  assert.equal(new Set(urls).size, urls.length);
  assert.deepEqual(
    urls.filter((url) => url.includes("/docs")),
    [`${origin}/docs`, `${origin}/docs/customization`],
  );
  assert(entries.every(({ url }) => new URL(url).origin === origin));
  // Only the ?tab addresses of / carry a query.
  assert(
    !urls.some(
      (url) => /#|\/api\/|\/newtab/.test(url) || /\?(?!tab=)/.test(url),
    ),
  );
});
