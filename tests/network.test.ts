import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  backgroundPreloadScript,
  backgroundSrcSet,
} from "../app/lib/backgrounds";
import { onSlowConnection } from "../app/lib/network";
import { thaiFontPreloadScript } from "../app/lib/thai-font";

const realNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
const connect = (connection?: object) =>
  Object.defineProperty(globalThis, "navigator", {
    value: { connection },
    configurable: true,
  });
afterEach(() => {
  if (realNavigator)
    Object.defineProperty(globalThis, "navigator", realNavigator);
});

test("only Data Saver and 2G/3G-class links count as slow", () => {
  for (const effectiveType of ["slow-2g", "2g", "3g"]) {
    connect({ effectiveType });
    assert.equal(onSlowConnection(), true, effectiveType);
  }
  connect({ effectiveType: "4g", saveData: true });
  assert.equal(onSlowConnection(), true);
  connect({ effectiveType: "4g" });
  assert.equal(onSlowConnection(), false);
  // Safari and Firefox don't report the connection at all.
  connect(undefined);
  assert.equal(onSlowConnection(), false);
});

type Link = Record<string, string>;

/** Runs a <head> script and returns the links it adds. */
function links(
  script: string,
  {
    path = "/",
    hash = "",
    host = "yktn.moe",
    saved = null as string | null,
    languages = ["en-US"],
    connection = undefined as object | undefined,
  } = {},
) {
  const added: Link[] = [];
  const link = () => {
    const element: Link = {};
    return Object.assign(element, {
      setAttribute: (name: string, value: string) => (element[name] = value),
    });
  };
  new Function(
    "location",
    "localStorage",
    "navigator",
    "document",
    "window",
    "innerWidth",
    "devicePixelRatio",
    script,
  )(
    { pathname: path, hash, hostname: host },
    { getItem: () => saved },
    { languages, language: languages[0], connection },
    {
      createElement: link,
      head: { appendChild: (element: Link) => added.push(element) },
      documentElement: { style: { setProperty: () => {} } },
    },
    {},
    1194,
    2,
  );
  return added;
}

test("the Thai font is preloaded only for visitors who will see Thai", () => {
  const script = thaiFontPreloadScript(["/a.woff2", "/b.woff2"]);
  const count = (options?: Parameters<typeof links>[1]) =>
    links(script, options).length;
  assert.equal(count(), 0);
  assert.equal(count({ languages: ["th-TH", "en"] }), 2);
  assert.equal(count({ languages: ["ja", "th"] }), 2);
  assert.equal(count({ languages: ["ja"] }), 0);
  assert.equal(count({ saved: '{"language":"th"}' }), 2);
  // A saved choice beats the browser, and the address beats both.
  assert.equal(count({ saved: '{"language":"en"}', languages: ["th"] }), 0);
  assert.equal(count({ saved: '{"language":"en"}', hash: "#th" }), 2);
  assert.equal(count({ saved: '{"language":"th"}', hash: "#lang=en" }), 0);
  assert.equal(count({ saved: "not json", languages: ["th"] }), 2);
  assert.equal(count({ host: "www.xn--12c9d9bs.xn--o3cw4h" }), 2);
  assert.equal(count({ path: "/th/docs" }), 2);
  assert.equal(count({ path: "/docs", languages: ["th"] }), 0);
  assert.equal(count({ path: "/newtab", languages: ["th"] }), 0);
});

test("pages without the frame don't download a still", () => {
  for (const path of ["/docs", "/th/docs/api", "/mdeditor", "/newtab"])
    assert.equal(links(backgroundPreloadScript, { path }).length, 0, path);
  for (const path of ["/", "/blog", "/blog/docs"])
    assert.equal(links(backgroundPreloadScript, { path }).length, 1, path);
});

test("the still is preloaded with the same srcset the frame's <img> uses", () => {
  for (const [connection, slow] of [
    [undefined, false],
    [{ effectiveType: "3g" }, true],
  ] as const) {
    const [link] = links(backgroundPreloadScript, { connection });
    const number = /(\d+)\.webp/.exec(link.imagesrcset)![1];
    assert.equal(
      link.imagesrcset,
      backgroundSrcSet(`/bg/${number}.webp`, slow),
    );
    assert.equal(link.imagesrcset.includes("1920w"), !slow);
  }
});
