import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import * as runtime from "react/jsx-runtime";
import { evaluate } from "@mdx-js/mdx";
import MdEditor from "../app/mdeditor/md-editor";
import { remarkColorTag } from "../app/lib/mdx/remark-color-tag";
import { profileMdxComponents } from "../app/profile/mdx-components";

test("the editor is a text box, a preview and a row of tag buttons", () => {
  const html = renderToStaticMarkup(<MdEditor />);
  assert.match(html, /<textarea [^>]*aria-label="Markdown"/);
  assert.match(html, /aria-label="Preview"/);
  assert.match(html, /aria-label="Insert a tag"/);
  assert.match(html, /<button[^>]*>.*?names/);
  assert.doesNotMatch(html, /<select/);
});

test("markdown with custom tags compiles the way the preview does", async () => {
  const { default: Content } = await evaluate(
    '## Hi\n\ni am <lgbtq nonbinary />, <color pink>pink</color> and into <Game name="Celeste" />.',
    { ...runtime, baseUrl: import.meta.url, remarkPlugins: [remarkColorTag] },
  );
  const html = renderToStaticMarkup(
    <Content components={profileMdxComponents} />,
  );
  assert.match(html, /<h2[^>]*>Hi<\/h2>/);
  assert.match(html, /data-flag-link="nonbinary"/);
  assert.match(html, /data-color="pink"/);
  assert.match(html, /data-game="Celeste"/);
});
