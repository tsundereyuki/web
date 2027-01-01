import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import Lgbtq from "../../components/mdx/lgbtq";
import { COLOR_PRESETS } from "../../components/mdx/color";
import { IDENTITIES } from "../../components/mdx/identities";

test("<lgbtq> on its own is the rainbow flag and LGBTQ+", () => {
  const html = renderToStaticMarkup(<Lgbtq />);
  assert.match(html, /data-flag-link="lgbtq"/);
  assert.match(html, /data-preset="lgbtq"[^>]*>lgbtq\+<\/span>/);
});

test("<lgbtq> shows the gender it's given, by bare prop or `gender`", () => {
  for (const html of [
    renderToStaticMarkup(<Lgbtq nonbinary />),
    renderToStaticMarkup(<Lgbtq gender="Non-Binary" />),
  ]) {
    assert.match(
      html,
      /^<button [^>]*data-flag-link="nonbinary"[^>]*><svg [^>]*data-flag="nonbinary"[\s\S]*<\/svg> <span [^>]*data-preset="nonbinary"[^>]*>non-binary<\/span><\/button>$/,
    );
  }
});

test("<lgbtq enby /> is non-binary by its short name", () => {
  const html = renderToStaticMarkup(<Lgbtq enby />);
  assert.match(html, /title="What Non-binary means"/);
  assert.match(html, /data-preset="enby"[^>]*>enby<\/span>/);
});

test("<lgbtq> text replaces the name, and `static` stills the gradient", () => {
  const html = renderToStaticMarkup(
    <Lgbtq transgender static>
      trans
    </Lgbtq>,
  );
  assert.match(html, /data-preset="transgender"[^>]*>trans<\/span>/);
  assert.doesNotMatch(html, /data-animated/);
});

test("<lgbtq> with an unknown gender renders nothing", () => {
  assert.equal(renderToStaticMarkup(<Lgbtq gender="unknown" />), "");
});

test("every identity has its text in both languages and a color preset", () => {
  for (const [key, identity] of Object.entries(IDENTITIES)) {
    assert.ok(identity.name.th && identity.summary.th && identity.word, key);
    assert.ok(identity.href.startsWith("https://en.pronouns.page/"), key);
    assert.ok(COLOR_PRESETS[key as keyof typeof COLOR_PRESETS], key);
  }
  // Presets leave out the flags' black stripes.
  assert.equal(COLOR_PRESETS.nonbinary, "#fcf434, #ffffff, #9c59d1");
  assert.equal(COLOR_PRESETS.asexual, "#a3a3a3, #ffffff, #800080");
});

test("markdown renames <lgbtq> like <color>", async () => {
  const { evaluate } = await import("@mdx-js/mdx");
  const runtime = await import("react/jsx-runtime");
  const { siteMdxComponents } =
    await import("../../components/mdx/site-components");
  const { remarkColorTag } = await import("../../lib/mdx/remark-color-tag");
  const { default: Content } = await evaluate(
    'i am <lgbtq genderfluid /> and <lgbtq gender="lesbian" />.',
    { ...runtime, baseUrl: import.meta.url, remarkPlugins: [remarkColorTag] },
  );
  const html = renderToStaticMarkup(<Content components={siteMdxComponents} />);
  assert.match(html, /data-flag-link="genderfluid"/);
  assert.match(html, /data-flag-link="lesbian"/);
});
