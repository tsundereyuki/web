import assert from "node:assert/strict";
import { test } from "node:test";
import { SnowLedge } from "../../lib/theme/snow-ledge";
import { alphaOf } from "../../lib/theme/snow-surfaces";

test("snow builds up on a surface, but never past its full depth", () => {
  const ledge = new SnowLedge(120, 36, 8);
  ledge.add(60, 12);
  assert.ok(ledge.depthAt(60) > ledge.depthAt(66));
  assert.equal(ledge.depthAt(90), 0);
  for (let n = 0; n < 4000; n++) {
    ledge.add((n * 7) % 120, 20);
    ledge.step(1 / 60);
  }
  assert.ok(ledge.depthAt(60) > 2);
  ledge.depth.forEach((depth, i) =>
    assert.ok(depth >= 0 && depth <= ledge.full[i] + 0.5),
  );
});

test("snow doesn't lie beside a surface or down its round ends", () => {
  const pill = new SnowLedge(100, 40, 999);
  assert.equal(pill.surfaceAt(-1), null);
  assert.equal(pill.surfaceAt(101), null);
  assert.equal(pill.surfaceAt(1), null);
  assert.equal(pill.surfaceAt(50), 0);
});

test("brushing clears only the snow around the pointer", () => {
  const ledge = new SnowLedge(200, 100, 0);
  ledge.depth.set(ledge.full);
  const before = ledge.depthAt(150);
  ledge.brush(60, 14);
  assert.equal(ledge.depthAt(60), 0);
  assert.equal(ledge.depthAt(150), before);
});

test("reads the opacity of computed colours", () => {
  assert.equal(alphaOf("rgb(1, 2, 3)"), 1);
  assert.equal(alphaOf("rgba(0, 0, 0, 0)"), 0);
  assert.equal(alphaOf("oklch(1 0 0 / 0.1)"), 0.1);
  assert.equal(alphaOf("oklab(0.2 0 0)"), 1);
  assert.equal(alphaOf("color(srgb 1 1 1 / 4%)"), 0.04);
});
