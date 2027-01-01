import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server";
import {
  docsHostRedirect,
  docsHostScript,
  siteHost,
  siteHref,
} from "../../lib/docs/docs-host";
import { proxy } from "../../proxy";

test("only hosts with docs. in front of a domain are docs hosts", () => {
  assert.equal(siteHost("docs.yuki.in.th"), "yuki.in.th");
  assert.equal(siteHost("DOCS.Example.com:8080"), "example.com:8080");
  assert.equal(
    siteHost("docs.xn--12c9d9bs.xn--o3cw4h"),
    "xn--12c9d9bs.xn--o3cw4h",
  );
  assert.equal(siteHost("docs.localhost:3000"), "localhost:3000");
  for (const host of [
    "yuki.in.th",
    "docs.com",
    "mydocs.example.com",
    "www.docs.example.com",
    "docs.evil.com/x",
    "",
    null,
  ])
    assert.equal(siteHost(host), null, String(host));
});

test("a docs host opens the docs, in the language asked for", () => {
  const host = "docs.yuki.in.th";
  assert.equal(docsHostRedirect(host, "/"), "/docs");
  assert.equal(docsHostRedirect(host, "/", "?ref=x"), "/docs?ref=x");
  assert.equal(docsHostRedirect(host, "/en"), "/docs");
  assert.equal(docsHostRedirect(host, "/TH/"), "/th/docs");
  assert.equal(docsHostRedirect(host, "/", "?tab=dev"), null);
  assert.equal(docsHostRedirect(host, "/newtab"), null);
  assert.equal(docsHostRedirect("yuki.in.th", "/"), null);
});

test("links from the docs to the site leave the docs host", () => {
  const at = (host: string) => ({ host, protocol: "https:" });
  assert.equal(siteHref("/", at("docs.yuki.in.th")), "https://yuki.in.th/");
  assert.equal(siteHref("/?tab=more", at("yuki.in.th")), "/?tab=more");
});

test("the page is marked before paint on exactly the docs hosts", () => {
  for (const hostname of [
    "docs.yuki.in.th",
    "docs.localhost",
    "yuki.in.th",
    "docs.com",
    "mydocs.example.com",
    "localhost",
  ]) {
    const dataset: Record<string, string> = {};
    new Function("document", "location", docsHostScript)(
      { documentElement: { dataset } },
      { hostname },
    );
    assert.equal("docsHost" in dataset, siteHost(hostname) !== null, hostname);
  }
});

test("the proxy redirects a docs host's home and doesn't loop on /docs", async () => {
  const open = (path: string, headers: Record<string, string>) =>
    proxy(new NextRequest(`https://internal.test${path}`, { headers }));
  const location = async (path: string, headers: Record<string, string>) =>
    (await open(path, headers)).headers.get("location");
  assert.equal(
    await location("/", { host: "docs.yuki.in.th" }),
    "https://internal.test/docs",
  );
  assert.equal(
    await location("/", { host: "x:1", "x-forwarded-host": "docs.yuki.in.th" }),
    "https://internal.test/docs",
  );
  assert.equal(await location("/docs", { host: "docs.yuki.in.th" }), null);
  assert.equal(await location("/", { host: "yuki.in.th" }), null);
});
