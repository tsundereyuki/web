import assert from "node:assert/strict";
import { test } from "node:test";
import { createDocument } from "@mixmark-io/domino";
import { renderToStaticMarkup } from "react-dom/server";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import SiteSettingsProvider from "../app/components/settings/site-settings-provider";
import PortfolioNavbar from "../app/components/layout/portfolio-navbar";
import { NavigationItem } from "../app/components/layout/bottom-navigation";
import SocialsView from "../app/more/socials-page";
import { Button } from "../components/ui/button";

test("header preserves portfolio routes without language hashes and the active page", () => {
  const html = renderToStaticMarkup(
    <PathnameContext.Provider value="/developing">
      <SiteSettingsProvider>
        <PortfolioNavbar />
      </SiteSettingsProvider>
    </PathnameContext.Provider>,
  );
  for (const path of ["/", "/developing", "/more"]) {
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
  // The popout menu (language and theme) only mounts once opened.
  assert.equal(document.getElementById("site-menu"), null);
  // Socials and docs moved to /more; the header holds only the navigation.
  assert.equal(document.querySelector('[aria-label="Social links"]'), null);
  assert.equal(document.querySelector('a[href="/docs"]'), null);
  assert.ok(
    document.querySelector(
      'button[aria-controls="site-menu"][aria-expanded="false"]',
    ),
  );
});

test("only the current page shows its label beside the icon", () => {
  for (const [path, label] of [
    ["/", "Home"],
    ["/developing", "Developing"],
    ["/more", "More"],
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

test("views inside More show a breadcrumb on the More item", () => {
  const document = createDocument(
    renderToStaticMarkup(
      <NavigationItem
        name="More"
        href="/more"
        icon={() => <svg aria-hidden="true" />}
        active
        crumb="Birthday"
        transition={{ duration: 0 }}
        onNavigate={() => {}}
      />,
    ),
  );
  const link = document.querySelector("a")!;
  assert.equal(link.getAttribute("href"), "/more");
  assert.equal(link.getAttribute("aria-label"), "More › Birthday");
  assert.equal(link.querySelector("[data-nav-crumb]")?.textContent, "Birthday");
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
    "https://instagram.com/hanasaniscute",
    "https://namemc.com/profile/Assendancy",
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
  assert.equal(document.querySelector('a[href="/more"]')?.textContent, "More");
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
