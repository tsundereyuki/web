import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getBirthdayCountdown,
  getBirthdayWishWindow,
} from "../../lib/more/birthday";

test("countdown targets Bangkok midnight on the birthday, not the birth clock time", () => {
  const countdown = getBirthdayCountdown(Date.parse("2026-12-30T06:12:00Z"));
  assert.equal(countdown.target, Date.parse("2026-12-31T00:00:00+07:00"));
  assert.deepEqual(
    [
      countdown.years,
      countdown.months,
      countdown.days,
      countdown.hours,
      countdown.minutes,
      countdown.seconds,
    ],
    [0, 0, 0, 10, 48, 0],
  );
  assert.equal(countdown.age, 16);
  assert.equal(countdown.isBirthday, false);
});

test("countdown keeps the final second until midnight arrives", () => {
  const target = Date.parse("2026-12-31T00:00:00+07:00");
  const countdown = getBirthdayCountdown(target - 1);
  assert.equal(countdown.seconds, 1);
  assert.equal(countdown.isBirthday, false);
});

test("birthday celebrates at zero through the rest of December 31 in Bangkok", () => {
  for (const date of [
    "2026-12-31T00:00:00+07:00",
    "2026-12-31T13:12:00+07:00",
    "2026-12-31T23:59:59+07:00",
  ]) {
    const countdown = getBirthdayCountdown(Date.parse(date));
    assert.equal(countdown.isBirthday, true);
    assert.deepEqual(
      [
        countdown.years,
        countdown.months,
        countdown.days,
        countdown.hours,
        countdown.minutes,
        countdown.seconds,
      ],
      [0, 0, 0, 0, 0, 0],
    );
  }
});

test("the next Bangkok year starts a new countdown even while UTC is December 31", () => {
  const countdown = getBirthdayCountdown(
    Date.parse("2027-01-01T00:00:00+07:00"),
  );
  assert.equal(countdown.target, Date.parse("2027-12-31T00:00:00+07:00"));
  assert.equal(countdown.isBirthday, false);
  assert.equal(countdown.age, 17);
  assert.deepEqual(
    [
      countdown.years,
      countdown.months,
      countdown.days,
      countdown.hours,
      countdown.minutes,
      countdown.seconds,
    ],
    [0, 11, 30, 0, 0, 0],
  );
});

test("countdown spans a leap year using calendar months", () => {
  const countdown = getBirthdayCountdown(
    Date.parse("2028-01-01T00:00:00+07:00"),
  );
  assert.equal(countdown.months, 11);
  assert.equal(countdown.days, 30);
  assert.equal(countdown.age, 18);
});

test("countdown uses calendar months and the remaining days", () => {
  for (const [date, months, days] of [
    ["2026-11-21T00:00:00+07:00", 1, 10],
    ["2026-11-30T00:00:00+07:00", 1, 1],
    ["2028-02-29T00:00:00+07:00", 10, 2],
    ["2026-12-01T00:00:00+07:00", 0, 30],
  ] as const) {
    const countdown = getBirthdayCountdown(Date.parse(date));
    assert.equal(countdown.years, 0);
    assert.equal(countdown.months, months);
    assert.equal(countdown.days, days);
  }
});

test("wish window opens at midnight, lasts 48 hours across years, and repeats annually", () => {
  const opensAt = Date.parse("2026-12-31T00:00:00+07:00");
  const closesAt = Date.parse("2027-01-02T00:00:00+07:00");
  assert.equal(getBirthdayWishWindow(opensAt - 1).isOpen, false);
  assert.equal(getBirthdayWishWindow(opensAt - 1).opensAt, opensAt);
  for (const now of [
    opensAt,
    Date.parse("2027-01-01T00:00:00+07:00"),
    closesAt - 1,
  ]) {
    assert.deepEqual(getBirthdayWishWindow(now), {
      isOpen: true,
      opensAt,
      closesAt,
    });
  }
  const nextBirthday = Date.parse("2027-12-31T00:00:00+07:00");
  assert.equal(getBirthdayWishWindow(closesAt).isOpen, false);
  assert.equal(getBirthdayWishWindow(closesAt).opensAt, nextBirthday);
  assert.equal(getBirthdayWishWindow(nextBirthday).isOpen, true);
});
