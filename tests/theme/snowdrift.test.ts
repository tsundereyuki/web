import assert from "node:assert/strict";
import { test } from "node:test";
import { CELL, Snowdrift } from "../../lib/theme/snowdrift";

const ground = (top = 359) => ({
  width: 380,
  height: 400,
  corner: 14,
  notch: { left: 95, right: 285, top, radius: 14 },
});
const total = (drift: Snowdrift) => drift.depth.reduce((a, b) => a + b, 0);
const run = (drift: Snowdrift, seconds: number) => {
  for (let t = 0; t < seconds; t += 1 / 60) drift.step(1 / 60);
};

test("settled snow is one piece, banked against the notch", () => {
  const drift = new Snowdrift();
  drift.setGround(ground());
  run(drift, 40);
  for (let i = 1; i < drift.depth.length; i++) {
    assert.ok(drift.depth[i] > 5, `bare ground at ${i * CELL}px`);
    const step = Math.abs(
      drift.surfaceAt(i * CELL) - drift.surfaceAt((i - 1) * CELL),
    );
    assert.ok(step < 4, `a ${step}px cliff at ${i * CELL}px`);
  }
});

test("landing snow adds to the drift where it falls", () => {
  const drift = new Snowdrift();
  drift.setGround(ground());
  drift.add(40, 12);
  assert.ok(Math.abs(total(drift) * CELL - 12) < 0.01);
  assert.ok(drift.depthAt(40) > drift.depthAt(44));
  assert.equal(drift.depthAt(80), 0);
});

test("snow that is too steep slides off the notch onto the floor", () => {
  const drift = new Snowdrift();
  drift.setGround(ground());
  drift.depth[drift.depth.length >> 2] = 0;
  // A tall pile on the notch's rounded corner.
  const edge = 98 / CELL;
  drift.depth[edge] = 30;
  drift.step(0.001);
  run(drift, 0.5);
  assert.ok(drift.depth[edge] < 10);
  assert.ok(drift.depthAt(90) > 3);
  assert.ok(drift.depth.every((depth) => depth >= 0));
});

test("the snow on top rides up when the notch grows", () => {
  const drift = new Snowdrift();
  drift.setGround(ground());
  drift.fill();
  const before = drift.depthAt(190);
  drift.setGround(ground(280));
  assert.ok(Math.abs(drift.depthAt(190) - before) < 1);
  assert.ok(drift.surfaceAt(190) < 280);
});
