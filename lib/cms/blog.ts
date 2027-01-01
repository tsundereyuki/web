import type { Language } from "../site-settings";

/** Something from the CMS in English, and in Thai when it has a translation. */
export type Localized<T> = { en: T; th?: T };

type Served = {
  /** The language the CMS answered in: the post's own if untranslated. */
  locale?: string;
};

/**
 * Pairs the CMS's answers for each language. An untranslated post comes back
 * the same in both, so it is only kept (and sent to the browser) once.
 */
export function pairLanguages<T extends Served>(en: T, th: T | undefined) {
  const localized: Localized<T> = { en };
  if (th?.locale && th.locale !== en.locale) localized.th = th;
  return localized;
}

export function inLanguage<T>(localized: Localized<T>, language: Language) {
  return (language === "th" && localized.th) || localized.en;
}

/** The `lang` for a post's text, when it isn't in the site's language. */
export function servedLanguage(post: Served, language: Language) {
  return post.locale && post.locale !== language ? post.locale : undefined;
}

export function formatPostDate(iso: string, language: Language = "en") {
  // The Gregorian year, as in the rest of the site's Thai.
  const locale = language === "th" ? "th-TH-u-ca-gregory" : "en-GB";
  const parts = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Bangkok",
  }).formatToParts(new Date(iso));
  // Written out from its parts: some browsers put an era in the Thai date.
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";
  return `${part("day")} ${part("month")} ${part("year")}`;
}

export function formatReadingTime(minutes: number, language: Language) {
  return language === "th" ? `อ่าน ${minutes} นาที` : `${minutes} min read`;
}
