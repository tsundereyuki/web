import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { languageRedirect } from "../lib/i18n/language-paths";
import { proxy } from "../proxy";

test("/th and /en open the home page in that language", () => {
  assert.equal(languageRedirect("/th"), "/#th");
  assert.equal(languageRedirect("/EN/"), "/#en");
});

test("/<lang>/<page> opens that page in that language, keeping its query", () => {
  assert.equal(languageRedirect("/th/profile"), "/?tab=profile#th");
  assert.equal(languageRedirect("/en/developing"), "/?tab=dev#en");
  assert.equal(languageRedirect("/th/birthday"), "/?tab=more&page=birthday#th");
  assert.equal(languageRedirect("/th/ny"), "/?tab=more&page=newyear#th");
  assert.equal(languageRedirect("/en/newyear"), "/?tab=more&page=newyear#en");
  assert.equal(
    languageRedirect("/th/more", "?page=ask"),
    "/?tab=more&page=ask#th",
  );
});

test("/<lang>/blog and its posts open in that language", () => {
  assert.equal(languageRedirect("/th/blog", "?page=2"), "/blog?page=2#th");
  assert.equal(languageRedirect("/th/blog/hi"), "/blog/hi#th");
  assert.equal(languageRedirect("/en/blog/hi/"), "/blog/hi#en");
  assert.equal(languageRedirect("/th/blog/hi/more"), null);
});

test("next=true is kept on the short New Year links", () => {
  assert.equal(
    languageRedirect("/th/ny", "?next=true"),
    "/?tab=more&page=newyear&next=true#th",
  );
});

test("other paths are left alone", () => {
  for (const path of [
    "/",
    "/fr",
    "/th/nope",
    "/th/docs",
    "/th/profile/x",
    "/thai",
  ])
    assert.equal(languageRedirect(path), null, path);
});

test("the proxy redirects /th/profile and leaves /th/docs to the docs", async () => {
  const response = await proxy(
    new NextRequest("https://yuki.in.th/th/profile"),
  );
  assert.ok([307, 308].includes(response.status));
  assert.equal(
    response.headers.get("location"),
    "https://yuki.in.th/?tab=profile#th",
  );
  const docs = await proxy(new NextRequest("https://yuki.in.th/th/docs"));
  assert.notEqual(docs.headers.get("location"), "https://yuki.in.th/#th");
});
