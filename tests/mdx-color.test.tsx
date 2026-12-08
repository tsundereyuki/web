import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import Color, { NAMED_COLORS } from "../components/mdx/color";

test("<color> uses the default color, and <color accent> the site accent", () => {
  const html = renderToStaticMarkup(<Color>hi</Color>);
  assert.match(html, /data-color="pink"/);
  assert.ok(html.includes(`color:${NAMED_COLORS.pink}`));
  assert.match(
    renderToStaticMarkup(<Color accent>hi</Color>),
    /color:var\(--site-accent\)/,
  );
  assert.match(html, />hi</);
});

test('<color pink> and <color value="pink"> use the named palette', () => {
  for (const html of [
    renderToStaticMarkup(<Color pink>hi</Color>),
    renderToStaticMarkup(<Color value="pink">hi</Color>),
  ]) {
    assert.match(html, /data-color="pink"/);
    assert.ok(html.includes(`color:${NAMED_COLORS.pink}`));
  }
});

test("<color value> accepts any CSS color", () => {
  const html = renderToStaticMarkup(<Color value="#ff8800">hi</Color>);
  assert.match(html, /data-color="custom"/);
  assert.match(html, /color:#ff8800/);
});

test("markdown maps <color> tags to the component", async () => {
  const { evaluate } = await import("@mdx-js/mdx");
  const runtime = await import("react/jsx-runtime");
  const { siteMdxComponents } =
    await import("../components/mdx/site-components");
  const { remarkColorTag } = await import("../app/lib/mdx/remark-color-tag");
  const { default: Content } = await evaluate(
    'Hi <color>default</color>, <color pink>pink</color> and <color value="#ff8800">orange</color>.',
    {
      ...runtime,
      baseUrl: import.meta.url,
      remarkPlugins: [remarkColorTag],
    },
  );
  const html = renderToStaticMarkup(<Content components={siteMdxComponents} />);
  assert.doesNotMatch(html, /<color/);
  assert.match(html, /<span data-color="pink"[^>]*>default<\/span>/);
  assert.match(html, /<span data-color="pink"[^>]*>pink<\/span>/);
  assert.match(html, /<span data-color="custom" style="color:#ff8800">orange/);
});
