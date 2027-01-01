import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import Names from "../../components/mdx/names";
import { NAME_LISTS } from "../../content/names";

test("<names> opens the default list, labelled by its title", () => {
  const html = renderToStaticMarkup(<Names />);
  assert.match(
    html,
    /^<button [^>]*data-names-link="default"[^>]*><span[^>]*>other names<\/span><\/button>$/,
  );
});

test("<names> text replaces the label; unknown lists render nothing", () => {
  assert.match(
    renderToStaticMarkup(<Names>yuki</Names>),
    />yuki<\/span><\/button>/,
  );
  assert.equal(renderToStaticMarkup(<Names list="nope" />), "");
});

test("every name list has its title in both languages", () => {
  for (const list of Object.values(NAME_LISTS)) {
    assert.ok(list.title.en && list.title.th);
    assert.ok(list.names.length > 0);
  }
});
