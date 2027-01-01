const BANGKOK_OFFSET = 7 * 60 * 60 * 1_000;

/** Midnight on January 1 in Bangkok, where the site keeps its time. */
function newYearMidnight(year: number) {
  return Date.parse(`${year}-01-01T00:00:00+07:00`);
}

/**
 * The time left until the next year begins in Bangkok. All of January 1 is
 * New Year's Day: the countdown rests at zero and `year` is the new year. With
 * `next` that day is skipped, and it counts to the year after straight away.
 */
export function getNewYearCountdown(now: number, next = false) {
  const bangkok = new Date(now + BANGKOK_OFFSET);
  const year = bangkok.getUTCFullYear();
  const isNewYear =
    !next && bangkok.getUTCMonth() === 0 && bangkok.getUTCDate() === 1;
  const target = newYearMidnight(isNewYear ? year : year + 1);
  const remaining = isNewYear
    ? 0
    : Math.max(0, Math.ceil((target - now) / 1_000));

  return {
    target,
    isNewYear,
    /** The year it is now. */
    year,
    days: Math.floor(remaining / 86_400),
    hours: Math.floor((remaining % 86_400) / 3_600),
    minutes: Math.floor((remaining % 3_600) / 60),
    seconds: remaining % 60,
  };
}

/**
 * Whether More shows the New Year tile: from December 1 to the end of
 * January 1 in Bangkok. The page itself opens by its address all year.
 */
export function isNewYearSeason(now: number) {
  const bangkok = new Date(now + BANGKOK_OFFSET);
  const month = bangkok.getUTCMonth();
  return month === 11 || (month === 0 && bangkok.getUTCDate() === 1);
}
