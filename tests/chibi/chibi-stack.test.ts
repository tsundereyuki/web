import assert from "node:assert/strict";
import { test } from "node:test";
import { drop, onHead, tower, type Box } from "../../lib/chibi/chibi-stack";

const at = (x: number, y = 300): Box => ({ x, y, width: 60, height: 100 });
const row = { a: at(0), b: at(60), c: at(500), d: at(560) };

test("dropped in the open, a chibi goes back to its place", () => {
  const home = { stack: {}, surface: null };
  assert.deepEqual(drop({}, "a", { ...row, a: at(250, 100) }), home);
  assert.deepEqual(drop({ a: "c" }, "a", { ...row, a: at(250, 100) }), home);
  // At its own place, its neighbour doesn't catch it.
  assert.deepEqual(drop({}, "a", row), home);
});

test("dropped on another, it stands on the top of that tower", () => {
  const first = drop({}, "a", { ...row, a: at(505, 210) }).stack;
  assert.deepEqual(first, { a: "c" });
  const boxes = { ...row, a: at(500, 206), b: at(495, 290) };
  assert.deepEqual(drop(first, "b", boxes).stack, { a: "c", b: "a" });
});

test("a chibi takes along whoever stands on it, never landing on them", () => {
  const stack = { b: "a", c: "b" };
  assert.deepEqual(tower(stack, "a"), ["a", "b", "c"]);
  const boxes = {
    a: at(560, 210),
    b: at(560, 116),
    c: at(560, 22),
    d: at(560),
  };
  assert.deepEqual(drop(stack, "a", boxes).stack, { b: "a", c: "b", a: "d" });
  assert.deepEqual(
    drop(stack, "b", { ...boxes, a: at(0), b: at(250, 0) }).stack,
    { c: "b" },
  );
});

test("it lands on the surface nearest its feet, but on a head first", () => {
  const button = { x: 240, y: 200, width: 80, height: 20 };
  const floor = { x: 0, y: 400, width: 900, height: 0 };
  const surfaces = [floor, button];
  const land = (box: Box) => drop({}, "a", { ...row, a: box }, surfaces);
  assert.equal(land(at(250, 95)).surface, 1);
  // Held over the button by its middle, its feet are below it.
  assert.equal(land(at(250, 150)).surface, 1);
  assert.equal(land(at(250, 295)).surface, 0);
  // Too high above it, or beside it.
  assert.equal(land(at(250, 20)).surface, null);
  assert.equal(land(at(340, 100)).surface, null);
  assert.deepEqual(land(at(505, 298)), { stack: { a: "c" }, surface: null });
});

test("from the open, a tower's member goes back on its tower", () => {
  const rest = { b: "a", c: "b" };
  const boxes = { a: at(0), b: at(250, 0), c: at(0, 206), d: at(560) };
  // Someone else took its place, so it goes on top.
  assert.deepEqual(drop({ c: "a", b: "d" }, "b", boxes, [], rest).stack, {
    c: "a",
    b: "c",
  });
  // Its base came along with it, so there's no tower to go back to.
  const carrying = { a: "b", c: "a" };
  assert.deepEqual(drop(carrying, "b", boxes, [], rest).stack, carrying);
});

test("standing on a head is centred, with the feet just in the hair", () => {
  assert.deepEqual(onHead(at(500), { width: 40, height: 80 }), {
    x: 510,
    y: 226,
  });
  // Hair to one side and a tall bow don't move it off the head.
  const bow = { ...at(500), feet: 0.4, hat: 0.2 };
  assert.deepEqual(onHead(bow, { width: 40, height: 80, feet: 0.75 }), {
    x: 494,
    y: 246,
  });
});
