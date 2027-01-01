import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatPostDate,
  inLanguage,
  pairLanguages,
  servedLanguage,
} from "../../lib/cms/blog";

const post = (locale: string, title: string) => ({ locale, title });

test("a translated post follows the site's language", () => {
  const both = pairLanguages(post("en", "Hi"), post("th", "หวัดดี"));
  assert.equal(inLanguage(both, "en").title, "Hi");
  assert.equal(inLanguage(both, "th").title, "หวัดดี");
  assert.equal(servedLanguage(inLanguage(both, "th"), "th"), undefined);
});

test("an untranslated post stays in its own language, sent once", () => {
  const english = pairLanguages(post("en", "Hi"), post("en", "Hi"));
  assert.equal(english.th, undefined);
  assert.equal(inLanguage(english, "th").title, "Hi");
  assert.equal(servedLanguage(inLanguage(english, "th"), "th"), "en");
  // Written in Thai, with no English version.
  const thai = pairLanguages(post("th", "หวัดดี"), post("th", "หวัดดี"));
  assert.equal(servedLanguage(inLanguage(thai, "en"), "en"), "th");
  // The Thai request failed.
  assert.equal(pairLanguages(post("en", "Hi"), undefined).th, undefined);
});

test("post dates use Bangkok's day and the Gregorian year", () => {
  assert.equal(formatPostDate("2026-12-31T18:00:00Z"), "1 January 2027");
  assert.equal(formatPostDate("2026-12-31T18:00:00Z", "th"), "1 มกราคม 2027");
});
