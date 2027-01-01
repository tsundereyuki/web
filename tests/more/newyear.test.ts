import assert from "node:assert/strict";
import { test } from "node:test";
import { findMorePage } from "../../lib/more/more-pages";
import { getNewYearCountdown, isNewYearSeason } from "../../lib/more/newyear";

const parts = (date: string | number) => {
  const { days, hours, minutes, seconds } = getNewYearCountdown(
    typeof date === "number" ? date : Date.parse(date),
  );
  return [days, hours, minutes, seconds];
};

test("counts down to midnight in Bangkok", () => {
  assert.deepEqual(parts("2026-12-31T21:10:00+07:00"), [0, 2, 50, 0]);
  assert.deepEqual(parts("2026-12-30T23:59:58+07:00"), [1, 0, 0, 2]);
});

test("keeps the last second until the year turns", () => {
  const midnight = Date.parse("2027-01-01T00:00:00+07:00");
  assert.deepEqual(parts(midnight - 1), [0, 0, 0, 1]);
  const before = getNewYearCountdown(midnight - 1);
  assert.equal(before.isNewYear, false);
  assert.equal(before.year, 2026);
  assert.equal(before.target, midnight);
  // Still December 31 in UTC.
  const after = getNewYearCountdown(midnight);
  assert.equal(after.isNewYear, true);
  assert.equal(after.year, 2027);
});

test("celebrates all of January 1, then counts to the next year", () => {
  const last = getNewYearCountdown(Date.parse("2027-01-01T23:59:59+07:00"));
  assert.equal(last.isNewYear, true);
  assert.deepEqual(parts("2027-01-01T23:59:59+07:00"), [0, 0, 0, 0]);
  const next = getNewYearCountdown(Date.parse("2027-01-02T00:00:00+07:00"));
  assert.equal(next.isNewYear, false);
  assert.equal(next.target, Date.parse("2028-01-01T00:00:00+07:00"));
  assert.deepEqual(parts("2027-01-02T00:00:00+07:00"), [364, 0, 0, 0]);
});

test("New Year is a view of More", () => {
  assert.equal(findMorePage("newyear")?.name.en, "New Year");
});

test("More shows New Year from December 1 to January 1 in Bangkok", () => {
  const inSeason = (date: string) => isNewYearSeason(Date.parse(date));
  assert.equal(inSeason("2027-11-30T23:59:59+07:00"), false);
  assert.equal(inSeason("2027-12-01T00:00:00+07:00"), true);
  assert.equal(inSeason("2027-12-31T23:59:59+07:00"), true);
  assert.equal(inSeason("2028-01-01T23:59:59+07:00"), true);
  assert.equal(inSeason("2028-01-02T00:00:00+07:00"), false);
  assert.equal(inSeason("2028-07-01T12:00:00+07:00"), false);
});

test("next=true counts to the following year on January 1", () => {
  const midnight = Date.parse("2027-01-01T00:00:00+07:00");
  const day = getNewYearCountdown(midnight, true);
  assert.equal(day.isNewYear, false);
  assert.equal(day.year, 2027);
  assert.equal(day.days, 365);
  assert.equal(day.target, Date.parse("2028-01-01T00:00:00+07:00"));
  // Any other day it changes nothing.
  const other = Date.parse("2026-12-31T21:10:00+07:00");
  assert.deepEqual(
    getNewYearCountdown(other, true),
    getNewYearCountdown(other),
  );
});
