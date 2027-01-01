import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { siteMdxComponents } from "../../components/mdx/site-components";
import { remarkColorTag } from "../../lib/mdx/remark-color-tag";

const DOCS = "content/docs/components/markdown";

/** The name a tag is written by: `<page>` for PageLink. */
function written(component: string) {
  for (const name of [component.toLowerCase(), "page"]) {
    const tag = { type: "mdxJsxTextElement", name };
    remarkColorTag()(tag);
    if (tag.name === component) return name;
  }
  return component;
}

test("every custom tag is in the docs, in both languages", () => {
  const tags = Object.keys(siteMdxComponents).filter((name) => name !== "a");
  for (const index of ["index.mdx", "index.th.mdx"]) {
    const text = readFileSync(`${DOCS}/${index}`, "utf8").toLowerCase();
    for (const tag of tags.map(written))
      assert.ok(
        text.includes(`\`<${tag.toLowerCase()}>\``),
        `${index}: ${tag}`,
      );
  }
});
