import assert from "node:assert/strict";
import { test } from "node:test";
import { flip, toggleTargets } from "../app/l2d/model";

test("expressions stack, but only one hand pose is held at a time", () => {
  const active = ["blush", "shh"].reduce<string[]>(flip, []);
  assert.deepEqual(flip(active, "mic"), ["blush", "mic"]);
  assert.deepEqual(flip(active, "blush"), ["shh"]);
});

test("a parameter shared by two toggles stays on for the active one", () => {
  const targets = toggleTargets(["shh"]);
  assert.equal(targets.Param213, 1);
  assert.equal(targets.Param198, 1);
  assert.equal(targets.Parammkf, 0);
});
