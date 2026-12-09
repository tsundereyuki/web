import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import Color from "../components/mdx/color";
import Location, { mapsUrl } from "../components/mdx/location";

test("<Location> shows 'Province, Country' and links to Google Maps", () => {
  const html = renderToStaticMarkup(
    <Location province="Chiang Mai" country="Thailand" />,
  );
  assert.match(html, />Chiang Mai, Thailand<\/a>/);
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
    await import("../components/mdx/site-components");
  const { remarkColorTag } = await import("../app/lib/mdx/remark-color-tag");
  const { default: Content } = await evaluate(
    'From <color pink><Location province="Chiang Mai" country="Thailand" /></color>.',
    { ...runtime, baseUrl: import.meta.url, remarkPlugins: [remarkColorTag] },
  );
  const html = renderToStaticMarkup(<Content components={siteMdxComponents} />);
  assert.match(
    html,
    /<span data-color="pink"[^>]*><a [^>]*>Chiang Mai, Thailand<\/a><\/span>/,
  );
});
