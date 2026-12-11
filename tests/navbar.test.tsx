import assert from "node:assert/strict";
import { test } from "node:test";
import { createDocument } from "@mixmark-io/domino";
import { renderToStaticMarkup } from "react-dom/server";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import SiteSettingsProvider from "../app/components/settings/site-settings-provider";
import PortfolioNavbar from "../app/components/layout/portfolio-navbar";
import { Button } from "../components/ui/button";

test("header preserves portfolio routes without language hashes and the active page", () => {
  const html = renderToStaticMarkup(
    <PathnameContext.Provider value="/developing">
      <SiteSettingsProvider>
        <PortfolioNavbar />
      </SiteSettingsProvider>
    </PathnameContext.Provider>,
  );
  for (const path of ["/", "/developing", "/birthday", "/ask"]) {
    assert.ok(html.includes(`href="${path}"`));
  }
  assert.match(html, /aria-label="Show more"/);
  assert.match(
    html,
    /aria-current="page"[^>]*href="\/developing"|href="\/developing"[^>]*aria-current="page"/,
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
  assert.equal(document.querySelectorAll("[data-active-highlight]").length, 1);
  // The popout menu (socials, docs, language) only mounts once opened.
  assert.equal(document.getElementById("site-menu"), null);
  const socials = document.querySelector('[aria-label="Social links"]')!;
  assert.equal(socials.children.length, 6);
  assert.equal(socials.parentElement?.parentElement?.tagName, "HEADER");
  assert.ok(
    socials.querySelector('a[href="https://www.last.fm/user/iqrfumi"]'),
  );
  for (const name of [
    "Discord",
    "GitHub",
    "Last.fm",
    "Instagram",
    "NameMC",
    "inquiries[at]yuki[dot]in[dot]th",
  ]) {
    assert.ok(socials.querySelector(`[aria-label^="${name} "]`));
  }
  assert.ok(
    document.querySelector(
      'button[aria-controls="site-menu"][aria-expanded="false"]',
    ),
  );
  assert.ok(html.includes('href="https://github.com/tsundereyuki"'));
});

test("only the current page shows its label beside the icon", () => {
  for (const [path, label] of [
    ["/", "Home"],
    ["/developing", "Developing"],
    ["/ask", "Ask"],
  ]) {
    const document = createDocument(
      renderToStaticMarkup(
        <PathnameContext.Provider value={path}>
          <SiteSettingsProvider>
            <PortfolioNavbar />
          </SiteSettingsProvider>
        </PathnameContext.Provider>,
      ),
    );
    const nav = document.querySelector('[aria-label="Primary navigation"]')!;
    for (const item of Array.from(nav.querySelectorAll("a, button"))) {
      assert.ok(item.querySelector("svg"), "every item keeps its icon");
      const text = item.textContent?.trim() ?? "";
      if (item.getAttribute("aria-current") === "page")
        assert.equal(text, label);
      else assert.equal(text, "", `${item.getAttribute("aria-label")}`);
    }
  }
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
