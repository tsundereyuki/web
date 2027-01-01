import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { L2D_OPTIONS } from "../../config/l2d";
import {
  TOGGLES,
  flip,
  startingToggles,
  toggleTargets,
  writeOptions,
} from "../../lib/l2d/model";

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

test("toggles that can be on together never share a parameter", () => {
  const items = TOGGLES.flatMap((group) => group.items);
  assert.equal(new Set(items.map(({ id }) => id)).size, items.length);
  for (const a of items)
    for (const b of items) {
      if (a === b || (a.slot && a.slot === b.slot)) continue;
      const shared = Object.keys(a.params).filter((id) => id in b.params);
      assert.deepEqual(shared, [], `${a.id} and ${b.id}`);
    }
});

test("the config lists every toggle, and no others", () => {
  const ids = TOGGLES.flatMap(({ items }) => items.map(({ id }) => id));
  assert.deepEqual(Object.keys(L2D_OPTIONS).sort(), [...ids].sort());
});

test("saving rewrites only the values in the config", async () => {
  const source = await readFile("config/l2d.ts", "utf8");
  const active = ["hearts", "no-sleeves"];
  const saved = writeOptions(source, active);
  const on = [...saved.matchAll(/^\s*"?([\w-]+)"?: true,/gm)].map((m) => m[1]);
  assert.deepEqual(on, active);
  assert.equal(writeOptions(saved, startingToggles(L2D_OPTIONS)), source);
  const placement = (text: string) => text.slice(text.indexOf("L2D_PLACEMENT"));
  assert.equal(placement(saved), placement(source));
});
