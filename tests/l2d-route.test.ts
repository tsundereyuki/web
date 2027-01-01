import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import sharp from "sharp";
import { GET } from "../app/api/l2d/[...path]/route";

const secret = process.env.CMS_API_SECRET;
const realFetch = globalThis.fetch;
let fetched: string[] = [];
let answer: () => Response;

before(() => {
  process.env.CMS_API_SECRET = "test";
  globalThis.fetch = (async (url: URL, init: RequestInit) => {
    fetched.push(url.pathname);
    assert.deepEqual(init.headers, { Authorization: "Bearer test" });
    return answer();
  }) as unknown as typeof fetch;
});
after(() => {
  globalThis.fetch = realFetch;
  if (secret === undefined) delete process.env.CMS_API_SECRET;
  else process.env.CMS_API_SECRET = secret;
});

const get = (path: string) =>
  GET(new Request("https://yuki.in.th"), {
    params: Promise.resolve({ path: path.split("/") }),
  });

test("only the model's own files are fetched", async () => {
  fetched = [];
  for (const path of [
    "fuyuka.vtube.json",
    "../other/fuyuka.moc3",
    "fuyuka.4096/../../secret.png",
  ])
    assert.equal((await get(path)).status, 404);
  assert.deepEqual(fetched, []);
});

test("the model is passed through and its textures shrink to WebP", async () => {
  fetched = [];
  answer = () => new Response("moc");
  const moc = await get("fuyuka.moc3");
  assert.equal(await moc.text(), "moc");

  const png = await sharp({
    create: { width: 4096, height: 4096, channels: 4, background: "#f27db3" },
  })
    .png()
    .toBuffer();
  answer = () => new Response(new Uint8Array(png));
  const texture = await get("fuyuka.4096/texture_00.png");
  const { format, width } = await sharp(await texture.arrayBuffer()).metadata();
  assert.deepEqual([format, width], ["webp", 2048]);
  assert.deepEqual(fetched, [
    "/-/files/api/v1/raw/Fuyuka/fuyuka.moc3",
    "/-/files/api/v1/raw/Fuyuka/fuyuka.4096/texture_00.png",
  ]);
});

test("a refused file is an error that isn't cached", async () => {
  answer = () => new Response("{}", { status: 401 });
  const response = await get("fuyuka.moc3");
  assert.equal(response.status, 502);
  assert.equal(response.headers.get("cache-control"), "no-store");
});
