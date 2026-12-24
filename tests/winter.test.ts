import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSettings } from "../app/lib/site-settings";
import { isWinter } from "../app/lib/winter";

test("automatic winter mode snows in December only", () => {
  for (let month = 0; month < 12; month++)
    assert.equal(isWinter("auto", new Date(2026, month, 15)), month === 11);
  assert.equal(isWinter("auto", new Date(2026, 11, 1, 0, 0)), true);
  assert.equal(isWinter("auto", new Date(2027, 0, 1, 0, 0)), false);
});

test("an explicit winter choice overrides the month", () => {
  assert.equal(isWinter("on", new Date(2026, 6, 1)), true);
  assert.equal(isWinter("off", new Date(2026, 11, 25)), false);
});

test("only explicit winter choices are read from saved settings", () => {
  assert.equal(parseSettings('{"winter":"on"}').winter, "on");
  assert.equal(parseSettings('{"winter":"off"}').winter, "off");
  for (const value of ['{"winter":"auto"}', '{"winter":true}', "{}", null])
    assert.equal("winter" in parseSettings(value), false);
});
