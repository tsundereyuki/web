import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import * as runtime from "react/jsx-runtime";
import { evaluate } from "@mdx-js/mdx";
import SiteSettingsProvider from "../../components/settings/site-settings-provider";
import { siteMdxComponents } from "../../components/mdx/site-components";
import { LANGUAGES } from "../../content/languages";
import { ALL_LANGUAGES } from "../../generated/languages";
import { ALL_PROGRAMMING_LANGUAGES } from "../../generated/proglangs";
import { remarkColorTag } from "../../lib/mdx/remark-color-tag";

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
  for (const flag of ["TH", "US", "JP"])
    assert.ok(markup.includes(`/flags/${flag}.svg`), flag);
});

test("set picks languages, without a total unless asked", async () => {
  assert.equal(await text('i know <languages set="Thai" />'), "i know Thai");
  assert.equal(
    await text('i know <languages set="japanese, thai, th" />'),
    "i know Japanese and Thai",
  );
  assert.equal(
    await text('i know <languages set="Thai" count />'),
    "i know 1 language, Thai",
  );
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
  assert.match(
    one,
    /data-known-item="TypeScript"[^>]*><img[^>]*typescript\.svg/,
  );
  assert.doesNotMatch(one, /programming/);
});

test("studying lists the file's studying array instead", async () => {
  const saved = LANGUAGES.studying;
  try {
    LANGUAGES.studying = ["Korean", "French"];
    for (const prop of ["studying", "studying={true}", 'studying="true"'])
      assert.equal(
        await text(`i study <languages ${prop} />`),
        "i study 2 languages, Korean and French",
      );
    for (const prop of ["studying={false}", 'studying="false"'])
      assert.match(await text(`<languages ${prop} />`), /^3 languages, Thai/);
    LANGUAGES.studying = [];
    assert.equal(await text("<languages studying />"), "");
  } finally {
    LANGUAGES.studying = saved;
  }
});

test("set takes any language, and shows unknown ones by name", async () => {
  const markup = await html(
    '<languages set="Korean, klingon" /> <proglang set="rust, C++, Brainfuck" />',
  );
  for (const file of ["/flags/KR.svg", "/proglang/rust.svg", "cplusplus.svg"])
    assert.ok(markup.includes(file), file);
  assert.equal(
    await text('<languages set="Korean, klingon" />'),
    "Korean and klingon",
  );
  assert.equal(await text('<proglang set="Brainfuck" />'), "Brainfuck");
});

test("every flag and logo in the tables is a file in public", () => {
  for (const [, name, , country] of ALL_LANGUAGES)
    if (country) assert.ok(existsSync(`public/flags/${country}.svg`), name);
  for (const [name, logo] of ALL_PROGRAMMING_LANGUAGES)
    assert.ok(existsSync(`public/proglang/${logo}.svg`), name);
});
