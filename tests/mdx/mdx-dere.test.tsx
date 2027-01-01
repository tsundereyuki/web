import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import Dere from "../../components/mdx/dere";

test("<dere> shows the type it's given, by bare prop or `type`", () => {
  for (const html of [
    renderToStaticMarkup(<Dere tsundere />),
    renderToStaticMarkup(<Dere type="Tsundere" />),
  ]) {
    assert.match(
      html,
      /^<button [^>]*data-dere-link="tsundere"[^>]*><svg [^>]*data-dere="tsundere"[\s\S]*<\/svg> <span [^>]*data-color="gradient"[^>]*>tsundere<\/span><\/button>$/,
    );
  }
  assert.match(renderToStaticMarkup(<Dere />), /data-dere-link="deredere"/);
});

test("<dere> text replaces the name; an unknown type renders nothing", () => {
  const html = renderToStaticMarkup(
    <Dere yandere static>
      yan
    </Dere>,
  );
  assert.match(html, />yan<\/span>/);
  assert.doesNotMatch(html, /data-animated/);
  assert.equal(renderToStaticMarkup(<Dere type="unknown" />), "");
});

test("markdown renames <dere> like <color>", async () => {
  const { evaluate } = await import("@mdx-js/mdx");
  const runtime = await import("react/jsx-runtime");
  const { siteMdxComponents } =
    await import("../../components/mdx/site-components");
  const { remarkColorTag } = await import("../../lib/mdx/remark-color-tag");
  const { default: Content } = await evaluate("i am a <dere kuudere />.", {
    ...runtime,
    baseUrl: import.meta.url,
    remarkPlugins: [remarkColorTag],
  });
  assert.match(
    renderToStaticMarkup(<Content components={siteMdxComponents} />),
    /data-dere-link="kuudere"/,
  );
});
