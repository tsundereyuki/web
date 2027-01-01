import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  BACKGROUND_WIDTHS,
  BACKGROUNDS,
  randomBackground,
} from "../../lib/theme/backgrounds";
import { profileImages } from "../../generated/pfp-images";

test("every listed background exists in public/bg", () => {
  for (const src of BACKGROUNDS) assert.ok(existsSync(`public${src}`), src);
});

test("a new random background is never the previous one", () => {
  for (let i = 0; i < 200; i++) {
    const previous = randomBackground();
    assert.notEqual(randomBackground(previous), previous);
  }
});

test("picks across the whole list", () => {
  const seen = new Set(
    BACKGROUNDS.map((_, i) =>
      randomBackground("", () => i / BACKGROUNDS.length),
    ),
  );
  assert.equal(seen.size, BACKGROUNDS.length);
});

test("every background has its phone and tablet copies and every avatar a thumbnail", () => {
  for (const src of BACKGROUNDS)
    for (const [folder] of BACKGROUND_WIDTHS)
      assert.ok(existsSync(`public${src.replace("/bg/", folder)}`), src);
  for (const src of profileImages)
    assert.ok(
      existsSync(
        `public${decodeURIComponent(src).replace("/pfp/", "/pfp-thumb/")}`,
      ),
      src,
    );
});
