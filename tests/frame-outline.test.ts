import assert from "node:assert/strict";
import { test } from "node:test";
import { outlinePath } from "../lib/frame-outline";

test("a frame with no bays is a rounded box, its inset a smaller one", () => {
  const frame = { width: 100, height: 60, radius: 10, bays: {} };
  assert.equal(
    outlinePath(frame),
    "M0 10A10 10 0 0 1 10 0L90 0A10 10 0 0 1 100 10L100 50A10 10 0 0 1 90 60L10 60A10 10 0 0 1 0 50Z",
  );
  assert.equal(
    outlinePath(frame, 2),
    "M2 10A8 8 0 0 1 10 2L90 2A8 8 0 0 1 98 10L98 50A8 8 0 0 1 90 58L10 58A8 8 0 0 1 2 50Z",
  );
});

test("the line goes around the notch, outside it when inset", () => {
  const path = outlinePath(
    {
      width: 200,
      height: 100,
      radius: 10,
      bays: {
        bottom: { left: 60, top: 70, right: 140, bottom: 100, radius: 5 },
      },
    },
    1,
  );
  // Up its right side, over its top and down its left side.
  assert.ok(
    path.includes(
      "L145 99A4 4 0 0 1 141 95L141 75A6 6 0 0 0 135 69L65 69A6 6 0 0 0 59 75L59 95A4 4 0 0 1 55 99",
    ),
    path,
  );
});
