import assert from "node:assert/strict";
import { test } from "node:test";
import { createWindow } from "@mixmark-io/domino";
import { act } from "react";
import SiteSettingsProvider from "../components/settings/site-settings-provider";
import PortfolioNavbar from "../components/navbar/portfolio-navbar";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import ShapeGrid from "../components/effects/ShapeGrid";
import { createRequire } from "node:module";

const { mock, setSystemTime } = createRequire(import.meta.url)("bun:test");
import { SETTINGS_KEY } from "../lib/site-settings";

test("language controls, locale preferences, and ShapeGrid hover colors follow the site accent", async (context) => {
  const browser = createWindow(
    '<!doctype html><html><body><div id="root"></div></body></html>',
  );
  const url = new URL("https://example.test/ask?source=test#th");
  const entries = new Map<string, string>();
  const navigator = {
    userAgent: "Test",
    languages: ["th-TH", "en-US"],
    language: "th-TH",
  };
  Object.defineProperty(browser, "location", { value: url });
  Object.defineProperty(browser, "history", {
    value: {
      state: { preserved: true },
      replaceState: (_state: unknown, _title: string, path: string) => {
        url.href = new URL(path, url).href;
      },
    },
  });
  Object.defineProperty(browser, "localStorage", {
    value: {
      getItem: (key: string) => entries.get(key) ?? null,
      setItem: (key: string, value: string) => entries.set(key, value),
    },
  });
  const createElement = browser.document.createElement.bind(browser.document);
  Object.defineProperty(browser.document, "createElement", {
    value: (name: string) => {
      const element = createElement(name);
      Object.defineProperty(element, "getBoundingClientRect", {
        value: () => ({
          x: 0,
          y: 0,
          left: 0,
          top: 0,
          right: 32,
          bottom: 32,
          width: 32,
          height: 32,
        }),
      });
      if (name === "canvas")
        Object.defineProperty(element, "getContext", { value: () => null });
      return element;
    },
  });
  let accentChanged = () => {};
  let disconnected = false;
  const globals = {
    window: browser,
    document: browser.document,
    navigator,
    Event: browser.Event,
    // Motion checks element types when the navbar's popout menu animates.
    HTMLElement: browser.HTMLElement,
    SVGElement: browser.SVGElement,
    Element: browser.Element,
    getComputedStyle: (element: HTMLElement) => element.style,
    MutationObserver: class {
      constructor(callback: () => void) {
        accentChanged = callback;
      }
      observe() {}
      disconnect() {
        disconnected = true;
      }
    },
    // Radix positions the settings popover with these.
    ResizeObserver: class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
    // The navbar follows the playing song over this; here nothing plays.
    WebSocket: class {
      close() {}
    },
    requestAnimationFrame: (callback: () => void) => setTimeout(callback, 0),
    cancelAnimationFrame: (id: ReturnType<typeof setTimeout>) =>
      clearTimeout(id),
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  const previous = new Map(
    Object.keys(globals).map((key) => [
      key,
      Object.getOwnPropertyDescriptor(globalThis, key),
    ]),
  );
  for (const [key, value] of Object.entries(globals))
    Object.defineProperty(globalThis, key, { configurable: true, value });
  const originalShapeGrid = ShapeGrid;
  const { createRoot } = await import("react-dom/client");
  const root = createRoot(browser.document.getElementById("root")!);
  context.after(async () => {
    await act(async () => root.unmount());
    mock.module("../components/effects/ShapeGrid", () => ({
      default: originalShapeGrid,
    }));
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  });
  await act(async () =>
    root.render(
      <SiteSettingsProvider>
        <PathnameContext.Provider value="/">
          <PortfolioNavbar />
        </PathnameContext.Provider>
      </SiteSettingsProvider>,
    ),
  );
  assert.equal(browser.document.documentElement.lang, "th");
  assert.equal(url.href, "https://example.test/ask?source=test");
  assert.equal(
    entries.has(SETTINGS_KEY),
    false,
    "automatic selection must not become an explicit preference",
  );
  // Language lives in the settings popover behind the navbar's avatar.
  const settings = browser.document.querySelector<HTMLButtonElement>(
    'button[aria-label="การตั้งค่า"]',
  )!;
  assert.ok(settings);
  await act(async () => settings.click());
  const toggleLanguage = () =>
    browser.document.querySelector<HTMLButtonElement>(
      "button[data-language-toggle]",
    )!;
  assert.equal(toggleLanguage().getAttribute("lang"), "en");
  await act(async () => {
    toggleLanguage().click();
  });
  assert.equal(browser.document.documentElement.lang, "en");
  assert.equal(toggleLanguage().getAttribute("lang"), "th");
  assert.equal(JSON.parse(entries.get(SETTINGS_KEY)!).language, "en");
  assert.equal(url.hash, "");
  await act(async () => {
    browser.dispatchEvent(new browser.Event("languagechange"));
  });
  assert.equal(
    browser.document.documentElement.lang,
    "en",
    "manual selection overrides the browser locale",
  );
  await act(async () => {
    toggleLanguage().click();
  });
  assert.equal(browser.document.documentElement.lang, "th");
  assert.equal(JSON.parse(entries.get(SETTINGS_KEY)!).language, "th");
  const setting = (name: string) =>
    browser.document.querySelector<HTMLButtonElement>(
      `button[data-setting="${name}"]`,
    )!;
  const follow = (value: "on" | "off") => setting(`follow-cursor-${value}`);
  assert.equal(follow("on").getAttribute("aria-checked"), "true");
  await act(async () => follow("off").click());
  assert.equal(follow("off").getAttribute("aria-checked"), "true");
  assert.deepEqual(JSON.parse(entries.get(SETTINGS_KEY)!), {
    language: "th",
    followCursor: false,
  });
  await act(async () => follow("on").click());
  assert.deepEqual(JSON.parse(entries.get(SETTINGS_KEY)!), { language: "th" });
  assert.equal(setting("model-on").getAttribute("aria-checked"), "true");
  await act(async () => setting("model-off").click());
  assert.equal(setting("model-off").getAttribute("aria-checked"), "true");
  assert.equal(follow("on"), null, "nothing to follow the cursor");
  assert.deepEqual(JSON.parse(entries.get(SETTINGS_KEY)!), {
    language: "th",
    model: false,
  });
  await act(async () => setting("model-on").click());
  assert.ok(follow("on"));
  assert.deepEqual(JSON.parse(entries.get(SETTINGS_KEY)!), { language: "th" });
  const winter = (mode: string) =>
    browser.document.querySelector<HTMLButtonElement>(
      `button[data-winter-mode="${mode}"]`,
    )!;
  // The winter setting only shows in December.
  context.after(() => setSystemTime());
  const reopenOn = async (date: Date) => {
    setSystemTime(date);
    await act(async () => settings.click());
    await act(async () => settings.click());
  };
  await reopenOn(new Date(2027, 0, 2));
  assert.ok(toggleLanguage());
  assert.equal(winter("auto"), null);
  await reopenOn(new Date(2026, 11, 15));
  assert.equal(winter("auto").getAttribute("aria-checked"), "true");
  await act(async () => winter("off").click());
  assert.equal(winter("off").getAttribute("aria-checked"), "true");
  assert.deepEqual(JSON.parse(entries.get(SETTINGS_KEY)!), {
    language: "th",
    winter: "off",
  });
  await act(async () => winter("auto").click());
  assert.deepEqual(JSON.parse(entries.get(SETTINGS_KEY)!), { language: "th" });
  entries.clear();
  await act(async () => winter("on").click());
  assert.deepEqual(
    JSON.parse(entries.get(SETTINGS_KEY)!),
    { winter: "on" },
    "choosing winter mode does not save the language",
  );
  entries.clear();
  url.hash = "#work";
  await act(async () => {
    browser.dispatchEvent(new browser.Event("languagechange"));
  });
  assert.equal(browser.document.documentElement.lang, "th");
  assert.equal(url.hash, "#work", "section anchors are preserved");
  mock.module("../components/effects/ShapeGrid", () => ({
    default: ({
      hoverColor,
      hoverFillColor,
    }: {
      hoverColor: string;
      hoverFillColor: string;
    }) => <div data-palette={JSON.stringify([hoverColor, hoverFillColor])} />,
  }));
  const { default: SiteBackground } =
    await import("../components/layout/site-background");
  await act(async () => root.render(<SiteBackground />));
  const palette = () =>
    JSON.parse(
      browser.document
        .querySelector("[data-palette]")!
        .getAttribute("data-palette")!,
    );
  assert.deepEqual(palette(), ["#ededed", "#ededed"]);
  await act(async () => {
    browser.document.documentElement.style.setProperty(
      "--site-accent",
      "#ff0000",
    );
    accentChanged();
  });
  assert.deepEqual(palette(), ["#ff0000", "#ff0000"]);
  await act(async () => {
    browser.document.documentElement.style.removeProperty("--site-accent");
    accentChanged();
  });
  assert.deepEqual(palette(), ["#ededed", "#ededed"]);
  await act(async () => root.render(null));
  assert.equal(
    disconnected,
    true,
    "accent observer is disconnected on unmount",
  );
});
