import assert from "node:assert/strict";
import { test } from "node:test";
import { docsHome, i18n, isDocsPath } from "../../lib/i18n/i18n";
import { buildSitemap } from "../../lib/discovery/sitemap-entries";

test("docs languages: English at /docs, Thai at /th/docs", () => {
  assert.deepEqual(i18n.languages, ["en", "th"]);
  assert.equal(docsHome("en"), "/docs");
  assert.equal(docsHome("th"), "/th/docs");
});

test("docs paths are recognised in every language", () => {
  for (const path of ["/docs", "/docs/agents", "/th/docs", "/th/docs/agents"])
    assert.ok(isDocsPath(path), path);
  for (const path of ["/", "/docsx", "/th", "/th/docsx", "/developing"])
    assert.ok(!isDocsPath(path), path);
});

test("the sitemap keeps Thai docs pages", () => {
  const urls = buildSitemap(["/docs/agents", "/th/docs/agents"]).map(
    ({ url }) => url,
  );
  assert.ok(urls.includes("https://yuki.in.th/th/docs/agents"));
});
