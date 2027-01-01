import assert from "node:assert/strict";
import { test } from "node:test";
import { borderStyle, colorsIn } from "../../components/mdx/dialog-border";

// Bun has no CSS.supports; accept what looks like a color.
globalThis.CSS ??= {
  supports: (_: string, value: string) =>
    /^(#|rgb|hsl|oklch)|^(pink|white|aqua|blue)$/.test(value),
} as typeof CSS;

test("a gradient's colors, once, even when the animation mirrors them", () => {
  assert.deepEqual(
    colorsIn("linear-gradient(to right, #fcf434, #ffffff, #9c59d1)"),
    ["#fcf434", "#ffffff", "#9c59d1"],
  );
  // <color> animates A, B, C, B, A.
  assert.deepEqual(
    colorsIn(
      "linear-gradient(to right, aqua, white, rgb(1, 2, 3), white, aqua)",
    ),
    ["aqua", "white", "rgb(1, 2, 3)"],
  );
  assert.deepEqual(colorsIn("linear-gradient(45deg, pink 10%, blue 90%)"), [
    "pink",
    "blue",
  ]);
});

test("the ring loops back to its first color, and one color pulses", () => {
  assert.equal(
    (borderStyle(["red", "blue"]) as Record<string, string>)["--border-colors"],
    "red, blue, red",
  );
  assert.match(
    (borderStyle(["red"]) as Record<string, string>)["--border-colors"],
    /^red, color-mix\(in oklab, red 20%, transparent\), red$/,
  );
  assert.match(
    (borderStyle([]) as Record<string, string>)["--border-colors"],
    /^var\(--site-accent\)/,
  );
});
