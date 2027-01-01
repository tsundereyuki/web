import assert from "node:assert/strict";
import { test } from "node:test";
import { createDocument } from "@mixmark-io/domino";
import { renderToStaticMarkup } from "react-dom/server";
import {
  PathnameContext,
  SearchParamsContext,
} from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import SiteSettingsProvider from "../components/settings/site-settings-provider";
import PortfolioNavbar from "../components/navbar/portfolio-navbar";
import SocialsView from "../views/more/socials-page";
import { Button } from "../components/ui/button";

/** The navbar as rendered at `url`, e.g. "/?tab=dev". */
function navbarAt(url: string) {
  const { pathname, searchParams } = new URL(url, "https://yuki.in.th");
  return renderToStaticMarkup(
    <PathnameContext.Provider value={pathname}>
      <SearchParamsContext.Provider value={searchParams}>
        <SiteSettingsProvider>
          <PortfolioNavbar />
        </SiteSettingsProvider>
      </SearchParamsContext.Provider>
    </PathnameContext.Provider>,
  );
}

test("header preserves portfolio routes without language hashes and the active page", () => {
  const html = navbarAt("/?tab=dev");
  // Profile is hidden from the navbar for now.
  assert.ok(!html.includes(`href="/?tab=profile"`));
  for (const path of ["/", "/?tab=dev", "/?tab=more"]) {
    assert.ok(html.includes(`href="${path}"`));
  }
  // Settings (language) open from the avatar at the start of the bar.
  assert.match(html, /aria-label="Settings"/);
  assert.doesNotMatch(html, /aria-label="Show more"/);
  assert.match(
    html,
    /aria-current="page"[^>]*href="\/\?tab=dev"|href="\/\?tab=dev"[^>]*aria-current="page"/,
  );
  assert.doesNotMatch(html, /href="[^"]*#(?:en|th)"/);
  assert.match(html, /aria-label="Primary navigation"/);
  assert.match(html, /aria-label="Developing"/);
  const active = createDocument(html).querySelector('a[aria-current="page"]');
  assert.equal(active?.querySelector("[data-current-page]"), null);
  assert.equal(
    active?.querySelector("svg")?.getAttribute("aria-hidden"),
    "true",
  );
  const document = createDocument(html);
  // Every tab has a pill; only the current page's is shown.
  assert.equal(document.querySelectorAll("[data-lens][data-on]").length, 1);
  assert.ok(active?.querySelector("[data-lens][data-on]"));
  // Socials and docs moved to /more; the header holds only the navigation.
  assert.equal(document.querySelector('[aria-label="Social links"]'), null);
  assert.equal(document.querySelector('a[href="/docs"]'), null);
});

test("every page shows its icon, and only the current one its name", () => {
  for (const [path, current] of [
    ["/", "Home"],
    ["/?tab=dev", "Developing"],
    ["/blog", "Blog"],
    ["/blog/hello-world", "Blog"],
    ["/collections", "Collections"],
    ["/?tab=more", "More"],
  ]) {
    const document = createDocument(navbarAt(path));
    const nav = document.querySelector('[aria-label="Primary navigation"]')!;
    const links = Array.from(nav.querySelectorAll("a"));
    assert.deepEqual(
      links.map((link) => link.querySelector("[data-lens-label]")?.textContent),
      ["Home", "Developing", "Blog", "Collections", "More pages"],
    );
    // Only the current page's name is open; the rest unfold on hover.
    assert.deepEqual(
      links.map((link) =>
        link.querySelector("[data-open]")
          ? link.getAttribute("aria-label")
          : null,
      ),
      ["Home", "Developing", "Blog", "Collections", "More"].map((name) =>
        name === current ? name : null,
      ),
    );
    for (const link of links) assert.ok(link.querySelector("svg"));
    assert.deepEqual(
      links
        .filter((link) => link.getAttribute("aria-current") === "page")
        .map((link) => link.getAttribute("aria-label")),
      [current],
    );
  }
});

test("views inside More show a breadcrumb on the More item", () => {
  const document = createDocument(navbarAt("/?tab=more&page=ask"));
  const link = document.querySelector('a[aria-current="page"]')!;
  assert.equal(link.getAttribute("href"), "/?tab=more");
  assert.equal(link.getAttribute("aria-label"), "More › Ask");
  assert.equal(link.querySelector("[data-nav-crumb]")?.textContent, "Ask");
});

test("the Socials view lists every social link and the links page", () => {
  const document = createDocument(
    renderToStaticMarkup(
      <SiteSettingsProvider>
        <SocialsView />
      </SiteSettingsProvider>,
    ),
  );
  const nav = document.querySelector('[aria-labelledby="socials-title"]')!;
  for (const href of [
    "https://discord.com/users/969088519161139270",
    "https://github.com/tsundereyuki",
    "https://www.last.fm/user/iqrfumi",
    "https://instagram.com/sweetieyuuki",
    "https://namemc.com/profile/tsundereyuki",
    "https://namemc.com/profile/cuteyuka",
    "mailto:inquiries@yuki.in.th",
    "https://haunt.gg/rnn",
  ])
    assert.ok(nav.querySelector(`a[href="${href}"]`), href);
  assert.equal(
    nav
      .querySelector('a[href="mailto:inquiries@yuki.in.th"]')
      ?.getAttribute("target"),
    null,
  );
  assert.equal(
    document.querySelector('a[href="/?tab=more"]')?.textContent,
    "More",
  );
});

test("shared buttons continue to support links", () => {
  const link = renderToStaticMarkup(
    <Button asChild>
      <a href="https://example.com/ask">Ask</a>
    </Button>,
  );
  assert.match(link, /^<a /);
  assert.match(link, /href="https:\/\/example\.com\/ask"/);
  assert.doesNotMatch(link, /<button/);
});

test("the top navigation marks home without a visible label", () => {
  const html = renderToStaticMarkup(
    <PathnameContext.Provider value="/">
      <SiteSettingsProvider>
        <PortfolioNavbar />
      </SiteSettingsProvider>
    </PathnameContext.Provider>,
  );
  const active = createDocument(html).querySelector('a[aria-current="page"]');
  assert.equal(active?.getAttribute("href"), "/");
  assert.equal(active?.getAttribute("aria-label"), "Home");
  assert.equal(active?.querySelector("[data-current-page]"), null);
  assert.equal(
    active?.querySelector("svg")?.getAttribute("aria-hidden"),
    "true",
  );
});
