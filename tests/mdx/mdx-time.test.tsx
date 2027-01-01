import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import Color from "../../components/mdx/color";
import Time, { timeParts } from "../../components/mdx/time";

test("timeParts gives two-digit 24-hour time in the zone", () => {
  const instant = Date.parse("2026-12-11T06:05:09Z");
  assert.deepEqual(timeParts(instant), ["13", "05", "09"]);
  assert.deepEqual(timeParts(instant, "Asia/Tokyo"), ["15", "05", "09"]);
  assert.deepEqual(timeParts(Date.parse("2026-12-11T17:00:00Z")), [
    "00",
    "00",
    "00",
  ]);
});

test("timeParts falls back to Bangkok for an unknown zone", () => {
  const instant = Date.parse("2026-12-11T06:05:09Z");
  assert.deepEqual(timeParts(instant, "Not/AZone"), ["13", "05", "09"]);
});

test("<Time> renders a placeholder on the server, seconds shown", () => {
  const html = renderToStaticMarkup(<Time zone="Asia/Tokyo" />);
  assert.match(html, /<button[^>]*class="time-tag/);
  assert.match(html, /aria-pressed="true"/);
  assert.match(html, /data-time-zone="Asia\/Tokyo"/);
  // Dashes in digit-wide cells, so the real digits don't shift the text.
  const text = html.replace(/<[^>]+>/g, "");
  assert.match(text, /--:--/);
  assert.match(html, /w-\[1ch\] text-center">-</);
});

test("<Time> inherits the color of a surrounding <color>", () => {
  const html = renderToStaticMarkup(
    <Color nonbinary>
      <Time />
    </Color>,
  );
  assert.match(html, /data-preset="nonbinary"[^>]*><button[^>]*time-tag/);
  assert.match(html, /\[color:inherit\]/);
});
