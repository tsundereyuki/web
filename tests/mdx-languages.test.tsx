import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import * as runtime from "react/jsx-runtime";
import { evaluate } from "@mdx-js/mdx";
import SiteSettingsProvider from "../components/settings/site-settings-provider";
import { LANGUAGE_FLAGS } from "../components/mdx/flag";
import { siteMdxComponents } from "../components/mdx/site-components";
import { LANGUAGES } from "../content/languages";
import { remarkColorTag } from "../lib/mdx/remark-color-tag";

async function html(source: string) {
  const { default: Content } = await evaluate(source, {
    ...runtime,
    baseUrl: import.meta.url,
    remarkPlugins: [remarkColorTag],
  });
  return renderToStaticMarkup(
    <SiteSettingsProvider>
      <Content components={siteMdxComponents} />
    </SiteSettingsProvider>,
  );
}
const text = async (source: string) =>
  (await html(source))
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .replace(/ ,/g, ",")
    .trim();

test("<languages> counts and lists every language, with flags", async () => {
  assert.equal(
    await text("i know <languages />"),
    "i know 3 languages, Thai, English and Japanese",
  );
  const markup = await html("i know <languages />");
  for (const flag of ["thailand", "united kingdom", "japan"])
    assert.ok(markup.includes(`data-flag="${flag}"`), flag);
});

test("set picks languages, without a total unless asked", async () => {
  assert.equal(await text('i know <languages set="Thai" />'), "i know Thai");
  assert.equal(
    await text('i know <languages set="japanese, thai, klingon" />'),
    "i know Japanese and Thai",
  );
  assert.equal(
    await text('i know <languages set="Thai" count />'),
    "i know 1 language, Thai",
  );
  assert.equal(await text('i know <languages set="klingon" />'), "i know");
});

test("noCount and count={false} hide the total", async () => {
  for (const prop of ["noCount", "count={false}"])
    assert.equal(
      await text(`i know <languages ${prop} />`),
      "i know Thai, English and Japanese",
    );
});

test("<proglang> works the same, with logos", async () => {
  assert.match(
    await text("i write <proglang />"),
    /^i write \d+ programming languages?, /,
  );
  const one = await html('i write <proglang set="TypeScript" />');
  assert.match(one, /data-known-item="TypeScript"[^>]*><svg/);
  assert.doesNotMatch(one, /programming/);
});

test("every language's flag exists", () => {
  for (const { flag } of LANGUAGES.items)
    if (flag) assert.ok(LANGUAGE_FLAGS[flag], flag);
});
