import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import Flag from "../../components/mdx/flag";
import { IDENTITIES } from "../../components/mdx/flag-dialog";

test("<Flag> with text is one button that opens the identity's explanation", () => {
  const html = renderToStaticMarkup(
    <Flag nonbinary>
      <span>non-binary</span>
    </Flag>,
  );
  assert.match(
    html,
    /^<button [^>]*data-flag-link="nonbinary"[^>]*><svg [^>]*data-flag="nonbinary"[\s\S]*<\/svg> <span>non-binary<\/span><\/button>$/,
  );
  // The text names it, and it no longer leaves the site.
  assert.doesNotMatch(html, /aria-label=/);
  assert.doesNotMatch(html, /<a /);
});

test("a bare <Flag> is named for what it opens", () => {
  const html = renderToStaticMarkup(<Flag genderfluid />);
  assert.match(html, /aria-label="What Genderfluid means"/);
});

test("every identity has a summary in English and Thai", () => {
  for (const { name, summary } of Object.values(IDENTITIES)) {
    assert.ok(name.en && name.th && summary.en && summary.th);
  }
});

test("an unknown flag renders nothing", () => {
  assert.equal(renderToStaticMarkup(<Flag name="unknown" />), "");
});

test("<Flag lgbtq> draws the six-stripe rainbow and opens the LGBTQ+ explanation", () => {
  const html = renderToStaticMarkup(<Flag lgbtq />);
  assert.match(html, /data-flag="lgbtq"/);
  assert.equal(html.match(/<rect /g)?.length, 6);
  assert.match(html, /aria-label="What LGBTQ\+ means"/);
});
