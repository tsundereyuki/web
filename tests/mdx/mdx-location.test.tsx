import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import Color from "../../components/mdx/color";
import Location, { mapsUrl } from "../../components/mdx/location";

test("<Location> shows 'Province, Country' and links to Google Maps", () => {
  const html = renderToStaticMarkup(
    <Location province="Chiang Mai" country="Thailand" />,
  );
  // Thailand is a known country, so its flag comes first.
  assert.match(
    html,
    /<svg [^>]*data-flag="thailand"[^>]*>.*<\/svg> Chiang Mai, Thailand<\/a>/,
  );
  assert.ok(
    html.includes(
      `href="${mapsUrl("Chiang Mai, Thailand").replaceAll("&", "&amp;")}"`,
    ),
  );
  assert.equal(
    mapsUrl("Chiang Mai, Thailand"),
    "https://www.google.com/maps/search/?api=1&query=Chiang+Mai%2C+Thailand",
  );
  assert.match(html, /target="_blank"/);
});

test("<Location> handles one part, custom labels and nothing at all", () => {
  assert.match(
    renderToStaticMarkup(<Location country="Japan" />),
    /query=Japan"[^>]*>Japan</,
  );
  assert.match(
    renderToStaticMarkup(<Location province="Bangkok">home</Location>),
    /data-location="Bangkok"[^>]*>home</,
  );
  assert.equal(renderToStaticMarkup(<Location />), "");
});

test("<Location> inherits the color of a surrounding <color>", () => {
  const html = renderToStaticMarkup(
    <Color nonbinary>
      <Location province="Phuket" country="Thailand" />
    </Color>,
  );
  assert.match(
    html,
    /data-preset="nonbinary"[^>]*><a [^>]*style="color:inherit;text-decoration:none"/,
  );
});

test("markdown renders <Location> inside <color>", async () => {
  const { evaluate } = await import("@mdx-js/mdx");
  const runtime = await import("react/jsx-runtime");
  const { siteMdxComponents } =
    await import("../../components/mdx/site-components");
  const { remarkColorTag } = await import("../../lib/mdx/remark-color-tag");
  const { default: Content } = await evaluate(
    'From <color pink><Location province="Chiang Mai" country="Thailand" /></color>.',
    { ...runtime, baseUrl: import.meta.url, remarkPlugins: [remarkColorTag] },
  );
  const html = renderToStaticMarkup(<Content components={siteMdxComponents} />);
  assert.match(
    html,
    /<span data-color="pink"[^>]*><a [^>]*><svg [^>]*>.*<\/svg> Chiang Mai, Thailand<\/a><\/span>/,
  );
});

test("<Location> shows no flag for a country it doesn't know", () => {
  const html = renderToStaticMarkup(<Location country="Japan" />);
  assert.doesNotMatch(html, /<svg/);
  assert.match(html, />Japan<\/a>/);
});

test("<Location> finds its summary by province and country, in any case", async () => {
  const { placeFor } = await import("../../components/mdx/places");
  assert.equal(placeFor("chumphon", "thailand")?.name.en, "Chumphon, Thailand");
  assert.equal(placeFor("Bangkok")?.name.en, "Bangkok");
  assert.equal(placeFor(undefined, "Japan")?.name.en, "Japan");
  assert.equal(placeFor("Nowhere", "Atlantis"), null);
  const html = renderToStaticMarkup(
    <Location province="Chumphon" country="Thailand" />,
  );
  // Still a link to Google Maps underneath, marked as opening a dialog.
  assert.match(html, /<a [^>]*aria-haspopup="dialog"/);
});
