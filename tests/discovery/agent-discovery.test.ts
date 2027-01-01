import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server";
import {
  AGENT_LINK_HEADER,
  apiCatalog,
  robotsTxt,
  withAgentFrontMatter,
} from "../../lib/discovery/agent-discovery";
import { searchResultsMarkdown } from "../../lib/docs/search-markdown";
import { proxy } from "../../proxy";

test("robots.txt declares Content Signals for every user agent", () => {
  assert.match(
    robotsTxt(),
    /^User-agent: \*\nContent-Signal: search=yes, ai-input=yes, ai-train=no\nAllow: \//,
  );
});

test("pages send RFC 8288 Link headers to the API catalog and docs", async () => {
  const response = await proxy(
    new NextRequest("https://example.com/", {
      headers: { accept: "text/html" },
    }),
  );
  assert.equal(response.headers.get("link"), AGENT_LINK_HEADER);
  assert.match(
    AGENT_LINK_HEADER,
    /<\/\.well-known\/api-catalog>; rel="api-catalog"/,
  );
  assert.match(AGENT_LINK_HEADER, /<\/docs\/agents>; rel="service-doc"/);
});

test("the API catalog is an RFC 9727 linkset for the search endpoint", () => {
  const [entry] = apiCatalog().linkset;
  assert.equal(entry.anchor, "https://yuki.in.th/.well-known/search");
  assert.equal(entry["service-doc"][0].href, "https://yuki.in.th/docs/agents");
});

test("agent front matter joins an existing block or starts a new one", () => {
  const merged = withAgentFrontMatter('---\ntitle: "Home"\n---\n\n# Hi\n');
  assert.match(merged, /^---\nagent:\n {2}instructions: /);
  assert.match(
    merged,
    /endpoint: "https:\/\/yuki\.in\.th\/\.well-known\/search\?q=\{query\}"/,
  );
  assert.match(merged, /documentation: [^\n]+\ntitle: "Home"\n---\n\n# Hi/);
  assert.equal(merged.match(/^---$/gm)?.length, 2);
  assert.match(
    withAgentFrontMatter("# Hi\n"),
    /^---\nagent:[\s\S]*\n---\n\n# Hi\n$/,
  );
});

test("search results are Markdown under a 'Search results for' heading", () => {
  const markdown = searchResultsMarkdown("color", [
    {
      title: "Color",
      url: "https://yuki.in.th/docs/components/markdown/color",
      snippets: ["Colors  text\nwith a gradient."],
    },
  ]);
  assert.match(markdown, /^# Search results for: "color"\n/);
  assert.match(
    markdown,
    /1\. \[Color\]\(<https:\/\/yuki\.in\.th\/docs\/components\/markdown\/color>\)\n {3}- Colors text with a gradient\./,
  );
  assert.match(searchResultsMarkdown("zzz", []), /No results found\./);
});
