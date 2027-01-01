import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, test } from "node:test";
import { chibis } from "../../generated/chibis";
import { randomCast, sekaiUnits } from "../../lib/chibi/sekai-units";

describe("sekaiUnits", () => {
  test("finds the unit among a song's artists", () => {
    assert.deepEqual(sekaiUnits("Leo/need"), ["leo_need"]);
    assert.deepEqual(sekaiUnits("Orangestar, MORE MORE JUMP!"), [
      "more_more_jump",
    ]);
    assert.deepEqual(sekaiUnits("Vivid BAD SQUAD, 初音ミク"), [
      "vivid_bad_squad",
    ]);
    assert.deepEqual(sekaiUnits("ワンダーランズ×ショウタイム"), [
      "wonderlands_x_showtime",
    ]);
    assert.deepEqual(sekaiUnits("25時、ナイトコードで。"), ["nightcord_at_25"]);
    assert.deepEqual(sekaiUnits("25-ji, Nightcord de."), ["nightcord_at_25"]);
    assert.deepEqual(sekaiUnits("バーチャル・シンガー"), ["virtual_singer"]);
  });
  test("finds the units of members credited by name", () => {
    assert.deepEqual(
      sekaiUnits(
        "星乃一歌, 花里みのり, 小豆沢こはね, 天馬司, 宵崎奏, Hatsune Miku",
      ),
      [
        "leo_need",
        "more_more_jump",
        "vivid_bad_squad",
        "wonderlands_x_showtime",
        "nightcord_at_25",
      ],
    );
    assert.deepEqual(sekaiUnits("草薙寧々, 神代類"), [
      "wonderlands_x_showtime",
    ]);
  });
  test("ignores everyone else", () => {
    assert.deepEqual(sekaiUnits("Karu, Algorhythm Project"), []);
    assert.deepEqual(sekaiUnits("Hatsune Miku"), []);
    assert.deepEqual(sekaiUnits(""), []);
  });
});

test("every member appears once, in one of their own outfits", () => {
  for (const unit of Object.keys(chibis) as (keyof typeof chibis)[])
    for (const roll of [0, 0.5, 0.999]) {
      const cast = randomCast(unit, () => roll);
      assert.equal(cast.length, unit === "virtual_singer" ? 6 : 4);
      cast.forEach((chibi, i) => assert.ok(chibis[unit][i].includes(chibi)));
    }
});

test("every listed chibi exists", () => {
  for (const { src } of Object.values(chibis).flat(2))
    assert.ok(existsSync(`public${src}`), src);
});
