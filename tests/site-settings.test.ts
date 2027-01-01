import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_SETTINGS,
  detectLanguage,
  isThaiIdnHost,
  languageFromHash,
  parseSettings,
} from "../lib/site-settings";

test("missing or corrupt preferences restore safe defaults", () => {
  assert.equal(DEFAULT_SETTINGS.language, "en");
  for (const value of [null, "", "{bad", "null", "false", '"en"']) {
    assert.deepEqual(parseSettings(value), DEFAULT_SETTINGS);
  }
});

test("saved Thai preference survives parsing", () => {
  assert.deepEqual(
    parseSettings('{"language":"th","backgroundAnimation":false}'),
    { language: "th" },
  );
});

test("invalid language falls back safely", () => {
  assert.deepEqual(
    parseSettings('{"language":"fr","backgroundAnimation":false}'),
    { language: "en" },
  );
});

test("explicit saved English preferences are preserved", () => {
  assert.deepEqual(parseSettings('{"language":"en"}'), { language: "en" });
  assert.deepEqual(parseSettings("{}"), { language: "en" });
});

test("only turning the character or her cursor following off is kept", () => {
  assert.deepEqual(parseSettings('{"model":false}'), {
    language: "en",
    model: false,
  });
  assert.deepEqual(parseSettings('{"model":"no"}'), { language: "en" });
  assert.deepEqual(parseSettings('{"followCursor":false}'), {
    language: "en",
    followCursor: false,
  });
  for (const value of ["true", "null", '"false"', "0"])
    assert.deepEqual(parseSettings(`{"followCursor":${value}}`), {
      language: "en",
    });
});

test("language hashes accept Thai and English without consuming section anchors", () => {
  for (const hash of ["#th", "#TH", "#lang=th", "#%74h"])
    assert.equal(languageFromHash(hash), "th");
  for (const hash of ["#en", "#EN", "#lang=en"])
    assert.equal(languageFromHash(hash), "en");
  for (const hash of [
    "",
    "#more",
    "#developer",
    "#fr",
    "#lang=fr",
    "#%bad",
    "#en<script>",
  ])
    assert.equal(languageFromHash(hash), null);
});

test("browser locales select the first supported language and fall back to English", () => {
  assert.equal(detectLanguage(["th-TH", "en-US"]), "th");
  assert.equal(detectLanguage(["en-GB", "th"]), "en");
  assert.equal(detectLanguage(["ja-JP", "TH-th", "en"]), "th");
  assert.equal(detectLanguage(["ja-JP", "fr"]), "en");
  assert.equal(detectLanguage([]), "en");
});

test("Thai IDN hosts are recognized in punycode and Unicode forms", () => {
  for (const host of [
    "xn--12c9d9bs.xn--o3cw4h",
    "XN--12C9D9BS.XN--O3CW4H",
    "www.xn--12c9d9bs.xn--o3cw4h",
    "ยูกิ.ไทย",
    "www.ยูกิ.ไทย",
    "xn--12c9d9bs.xn--o3cw4h.",
  ]) {
    assert.equal(isThaiIdnHost(host), true);
  }
  for (const host of [
    "rynnie.cc",
    "www.rynnie.cc",
    "localhost",
    "",
    "example.ไทย",
  ]) {
    assert.equal(isThaiIdnHost(host), false);
  }
});

test("explicit choices override locale detection; missing or corrupt choices use the locale", () => {
  assert.deepEqual(parseSettings('{"language":"en"}', "th"), {
    language: "en",
  });
  assert.deepEqual(parseSettings('{"language":"th"}', "en"), {
    language: "th",
  });
  for (const value of [
    null,
    "",
    "{bad",
    "null",
    "false",
    "{}",
    '{"language":"fr"}',
  ]) {
    assert.deepEqual(parseSettings(value, "th"), { language: "th" });
  }
});
