import assert from "node:assert/strict";
import { test } from "node:test";
import {
  hslToHex,
  pickSongColors,
  rgbToHsl,
} from "../../lib/lyrics/song-accent";

const image = (...colors: [number, number, number, number][]) =>
  colors.flatMap(([r, g, b, count]) =>
    Array.from({ length: count }, () => [r, g, b, 255]).flat(),
  );

test("hsl round-trips", () => {
  const [h, s, l] = rgbToHsl(255, 0, 0);
  assert.deepEqual([h, s, l], [0, 1, 0.5]);
  assert.equal(hslToHex(h, s, l), "#ff0000");
  assert.equal(hslToHex(210, 0.5, 0.5), "#4080bf");
});

test("picks the cover's colourful hue over black and grey", () => {
  const colors = pickSongColors(
    image([0, 0, 0, 500], [128, 128, 128, 300], [40, 90, 220, 200]),
  );
  assert.ok(colors);
  const [h, , l] = rgbToHsl(
    ...([1, 3, 5].map((i) => parseInt(colors.accent.slice(i, i + 2), 16)) as [
      number,
      number,
      number,
    ]),
  );
  assert.ok(h > 210 && h < 235, `hue ${h}`);
  assert.ok(l > 0.7, "light enough to read on the dark frame");
  const [, , dark] = rgbToHsl(
    ...([1, 3, 5].map((i) =>
      parseInt(colors.background.slice(i, i + 2), 16),
    ) as [number, number, number]),
  );
  assert.ok(dark < 0.12, "the outer area stays near black");
});

test("grey, black and white covers keep the defaults", () => {
  assert.equal(
    pickSongColors(
      image([0, 0, 0, 400], [200, 200, 200, 400], [255, 255, 255, 200]),
    ),
    null,
  );
  assert.equal(pickSongColors([]), null);
});
