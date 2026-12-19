import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CREDIT_SECTIONS } from "../app/lib/credits";

const pages = ["content/docs/credits.mdx", "content/docs/credits.th.mdx"].map(
  (path) => [path, readFileSync(path, "utf8")] as const,
);

test("every credit in the modal is also on the docs Credits pages", () => {
  for (const section of CREDIT_SECTIONS)
    for (const item of section.items)
      for (const [path, text] of pages)
        assert.ok(
          text.includes(item.name),
          `${item.name} missing from ${path}`,
        );
});

test("every credit has a link and text in both languages", () => {
  for (const section of CREDIT_SECTIONS) {
    assert.ok(section.title.en && section.title.th);
    for (const item of section.items) {
      assert.match(item.href, /^https:\/\//, item.name);
      assert.ok(item.use.en && item.use.th, item.name);
    }
  }
});
