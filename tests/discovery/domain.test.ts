import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSitemap } from "../../lib/discovery/sitemap-entries";
import { robotsTxt } from "../../lib/discovery/agent-discovery";
import {
  checkHost,
  displayHostname,
  requestOrigin,
} from "../../lib/discovery/domain";

const headers = (entries: Record<string, string>) => new Headers(entries);

test("the request origin follows the visited domain", () => {
  assert.equal(
    requestOrigin(headers({ host: "xn--12c9d9bs.xn--o3cw4h" })),
    "https://xn--12c9d9bs.xn--o3cw4h",
  );
  assert.equal(
    requestOrigin(
      headers({ host: "internal:3000", "x-forwarded-host": "Alias.Example." }),
    ),
    "https://alias.example",
  );
  assert.equal(
    requestOrigin(headers({ host: "localhost:3000" })),
    "http://localhost:3000",
  );
  assert.equal(
    requestOrigin(headers({ host: "a.test", "x-forwarded-proto": "http" })),
    "http://a.test",
  );
});

test("hosts that aren't plain hostnames fall back to the canonical origin", () => {
  for (const host of [
    "",
    "evil.com/path",
    "user@evil.com",
    "evil.com:99999",
    "-bad.com",
    "a b.com",
    "evil.com#x",
  ])
    assert.equal(checkHost(host), null, host);
  assert.equal(requestOrigin(headers({})), "https://yuki.in.th");
  assert.equal(
    requestOrigin(headers({ host: "evil.com/x?" })),
    "https://yuki.in.th",
  );
});

test("sitemap and robots.txt use the visited domain", () => {
  const origin = "https://xn--12c9d9bs.xn--o3cw4h";
  const entries = buildSitemap(["/docs"], origin);
  assert(entries.length > 1);
  assert(entries.every(({ url }) => new URL(url).origin === origin));
  assert.match(
    robotsTxt(origin),
    /^Sitemap: https:\/\/xn--12c9d9bs\.xn--o3cw4h\/sitemap\.xml$/m,
  );
});

test("IDN hosts are shown in Unicode", () => {
  assert.equal(displayHostname("xn--12c9d9bs.xn--o3cw4h"), "ยูกิ.ไทย");
  assert.equal(displayHostname("www.xn--mnchen-3ya.de"), "www.münchen.de");
  assert.equal(displayHostname("yuki.in.th"), "yuki.in.th");
  assert.equal(displayHostname("xn--!!.com"), "xn--!!.com");
});
