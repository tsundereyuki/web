import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import sharp from "sharp";
import { GET } from "../../app/api/cover/route";
import { coverSrcSet } from "../../lib/cms/cover-sizes";
import { coverUrl } from "../../lib/cms/cover-url";

const SOURCE = "https://shop.example/cover.jpg?size=full&id=1";
const secret = process.env.CMS_API_SECRET;
const realFetch = globalThis.fetch;
let fetched: string[] = [];
let answer: () => Response;

before(async () => {
  process.env.CMS_API_SECRET = "test";
  const jpeg = await sharp({
    create: { width: 1000, height: 1500, channels: 3, background: "#f27db3" },
  })
    .jpeg()
    .toBuffer();
  answer = () => new Response(new Uint8Array(jpeg));
  globalThis.fetch = (async (url: string) => {
    fetched.push(url);
    return answer();
  }) as unknown as typeof fetch;
});
after(() => {
  globalThis.fetch = realFetch;
  if (secret === undefined) delete process.env.CMS_API_SECRET;
  else process.env.CMS_API_SECRET = secret;
});

const get = (path: string) =>
  GET(new Request(new URL(path, "https://yuki.in.th")));

test("a cover is shrunk to WebP and cached", async () => {
  fetched = [];
  const response = await get(`${coverUrl(SOURCE)}&w=320`);
  assert.equal(response.status, 200);
  assert.deepEqual(fetched, [SOURCE]);
  assert.match(response.headers.get("cache-control")!, /max-age=2592000/);
  const { format, width, height } = await sharp(
    await response.arrayBuffer(),
  ).metadata();
  assert.deepEqual([format, width, height], ["webp", 320, 480]);
});

test("unsigned addresses and other widths are never fetched", async () => {
  fetched = [];
  const other = coverUrl(SOURCE).replace("shop.example", "10.0.0.1");
  assert.equal((await get(other)).status, 403);
  assert.equal((await get("/api/cover?url=http://10.0.0.1/")).status, 403);
  assert.equal((await get(`${coverUrl(SOURCE)}&w=9999`)).status, 400);
  assert.deepEqual(fetched, []);
});

test("a cover that can't be made falls back to the original, briefly", async () => {
  const working = answer;
  try {
    for (const bad of [
      () => new Response(null, { status: 403 }),
      () => new Response("<html>"),
    ]) {
      answer = bad;
      const response = await get(coverUrl(SOURCE));
      assert.equal(response.status, 302);
      assert.equal(response.headers.get("location"), SOURCE);
      assert.equal(
        response.headers.get("cache-control"),
        "public, max-age=300",
      );
    }
  } finally {
    answer = working;
  }
});

test("only covers through the route get a srcset", () => {
  assert.match(coverSrcSet(coverUrl(SOURCE))!, /&w=160 160w, .*&w=640 640w$/);
  assert.equal(coverSrcSet(SOURCE), undefined);
});
