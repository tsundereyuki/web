import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import Color, { COLOR_PRESETS, NAMED_COLORS } from "../../components/mdx/color";

test("<color> uses the default color, and <color accent> the site accent", () => {
  const html = renderToStaticMarkup(<Color>hi</Color>);
  assert.match(html, /data-color="pink"/);
  assert.ok(html.includes(`color:${NAMED_COLORS.pink}`));
  assert.match(
    renderToStaticMarkup(<Color accent>hi</Color>),
    /color:var\(--site-accent\)/,
  );
  assert.match(html, />hi</);
});

test('<color pink> and <color value="pink"> use the named palette', () => {
  for (const html of [
    renderToStaticMarkup(<Color pink>hi</Color>),
    renderToStaticMarkup(<Color value="pink">hi</Color>),
  ]) {
    assert.match(html, /data-color="pink"/);
    assert.ok(html.includes(`color:${NAMED_COLORS.pink}`));
  }
});

test("<color value> accepts any CSS color", () => {
  const html = renderToStaticMarkup(<Color value="#ff8800">hi</Color>);
  assert.match(html, /data-color="custom"/);
  assert.match(html, /color:#ff8800/);
});

test("markdown maps <color> tags to the component", async () => {
  const { evaluate } = await import("@mdx-js/mdx");
  const runtime = await import("react/jsx-runtime");
  const { siteMdxComponents } =
    await import("../../components/mdx/site-components");
  const { remarkColorTag } = await import("../../lib/mdx/remark-color-tag");
  const { default: Content } = await evaluate(
    'Hi <color>default</color>, <color pink>pink</color> and <color value="#ff8800">orange</color>.',
    {
      ...runtime,
      baseUrl: import.meta.url,
      remarkPlugins: [remarkColorTag],
    },
  );
  const html = renderToStaticMarkup(<Content components={siteMdxComponents} />);
  assert.doesNotMatch(html, /<color/);
  assert.match(html, /<span data-color="pink"[^>]*>default<\/span>/);
  assert.match(html, /<span data-color="pink"[^>]*>pink<\/span>/);
  assert.match(html, /<span data-color="custom" style="color:#ff8800">orange/);
});

test("<color gradient> fills the text with a gradient in the given direction", () => {
  const html = renderToStaticMarkup(
    <Color
      gradient="pink, #60a5fa 40%, rgb(1, 2, 3)"
      direction="down-right"
      static
    >
      hi
    </Color>,
  );
  assert.match(html, /data-color="gradient"/);
  assert.ok(
    html.includes(
      `linear-gradient(to bottom right, ${NAMED_COLORS.pink}, #60a5fa 40%, rgb(1, 2, 3))`,
    ),
  );
  assert.match(html, /background-clip:text/);
  assert.doesNotMatch(html, /data-animated/);
  // Defaults to left-to-right; numbers are degrees.
  assert.ok(
    renderToStaticMarkup(<Color gradient="red, blue">hi</Color>).includes(
      "linear-gradient(to right,",
    ),
  );
  assert.ok(
    renderToStaticMarkup(
      <Color gradient="red, blue" direction="45">
        hi
      </Color>,
    ).includes("linear-gradient(45deg,"),
  );
  // A single stop is a plain color.
  assert.match(
    renderToStaticMarkup(<Color gradient="blue">hi</Color>),
    new RegExp(`color:${NAMED_COLORS.blue}`),
  );
});

test("gradients flow by default, looping over a mirrored tile", () => {
  const html = renderToStaticMarkup(
    <Color gradient="red, blue 40%" direction="left">
      hi
    </Color>,
  );
  assert.match(html, /data-animated="true"/);
  // Positions are dropped and the colors mirrored, so the tile loops.
  assert.ok(
    html.includes(
      `linear-gradient(to left, ${NAMED_COLORS.red}, ${NAMED_COLORS.blue}, ${NAMED_COLORS.red})`,
    ),
  );
  assert.match(html, /background-size:200% 100%/);
  // Flowing leftward: position 200% on a 200% tile moves it one tile left.
  assert.match(html, /--color-flow-to:200% 0/);
  assert.match(
    renderToStaticMarkup(
      <Color gradient="red, blue" direction="down">
        hi
      </Color>,
    ),
    /background-size:100% 200%.*--color-flow-to:0 -200%/,
  );
});

test("<color nonbinary> and <color preset> use the gradient presets", () => {
  for (const [name, html] of [
    [
      "nonbinary",
      renderToStaticMarkup(
        <Color nonbinary static>
          hi
        </Color>,
      ),
    ],
    [
      "genderfluid",
      renderToStaticMarkup(
        <Color preset="genderfluid" static>
          hi
        </Color>,
      ),
    ],
  ] as const) {
    assert.match(html, /data-color="gradient"/);
    assert.match(html, new RegExp(`data-preset="${name}"`));
    assert.ok(
      html.includes(`linear-gradient(to right, ${COLOR_PRESETS[name]})`),
    );
  }
  // Presets flow like other gradients and take a direction.
  const flowing = renderToStaticMarkup(
    <Color nonbinary direction="left">
      hi
    </Color>,
  );
  assert.match(flowing, /data-animated="true"/);
  assert.match(flowing, /linear-gradient\(to left,/);
  // An explicit gradient wins over a preset.
  assert.doesNotMatch(
    renderToStaticMarkup(
      <Color nonbinary gradient="red, blue">
        hi
      </Color>,
    ),
    /data-preset/,
  );
});

test("<color gradient> passes its gradient and left end on to tags inside", () => {
  const edge = (html: string) => html.match(/--color-edge:([^;"]+)/)?.[1];
  assert.equal(
    edge(renderToStaticMarkup(<Color gradient="#111 10%, #222">hi</Color>)),
    "#111",
  );
  const left = renderToStaticMarkup(
    <Color gradient="#111, #222 90%" direction="left" static>
      hi
    </Color>,
  );
  assert.equal(edge(left), "#222");
  assert.ok(
    left.includes("--color-gradient:linear-gradient(to left, #111, #222 90%)"),
  );
});
