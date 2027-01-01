import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import sharp from "sharp";
import { scrambler } from "../lib/l2d/scramble";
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
    "fuyuka.moc3",
    "fuyuka.4096/texture_00.png",
    "../other/fuyuka.moc3",
    "fuyuka.4096/../../secret.png",
  ])
    assert.equal((await get(path)).status, 404);
  assert.deepEqual(fetched, []);
});

const unscramble = async (response: Response, name: string) =>
  scrambler(name)(new Uint8Array(await response.arrayBuffer()));

test("the model and its shrunk textures are sent scrambled", async () => {
  fetched = [];
  const model = Uint8Array.from({ length: 1000 }, (_, i) => i);
  // Chunks that don't line up with the pattern's words.
  answer = () =>
    new Response(
      new ReadableStream({
        start(out) {
          for (const [from, to] of [
            [0, 3],
            [3, 10],
            [10, 1000],
          ])
            out.enqueue(model.slice(from, to));
          out.close();
        },
      }),
    );
  const moc = await get("fuyuka.moc3.bin");
  assert.notDeepEqual(new Uint8Array(await moc.clone().arrayBuffer()), model);
  assert.deepEqual(await unscramble(moc, "fuyuka.moc3"), model);

  const png = await sharp({
    create: { width: 4096, height: 4096, channels: 4, background: "#f27db3" },
  })
    .png()
    .toBuffer();
  answer = () => new Response(new Uint8Array(png));
  const texture = await get("fuyuka.4096/texture_00.png.bin");
  await assert.rejects(
    sharp(await texture.clone().arrayBuffer()).metadata(),
    /unsupported image format/,
  );
  const { format, width } = await sharp(
    await unscramble(texture, "texture_00.png"),
  ).metadata();
  assert.deepEqual([format, width], ["webp", 2048]);
  assert.deepEqual(fetched, [
    "/-/files/api/v1/raw/Fuyuka/fuyuka.moc3",
    "/-/files/api/v1/raw/Fuyuka/fuyuka.4096/texture_00.png",
  ]);
});

test("a refused file is an error that isn't cached", async () => {
  answer = () => new Response("{}", { status: 401 });
  const response = await get("fuyuka.moc3.bin");
  assert.equal(response.status, 502);
  assert.equal(response.headers.get("cache-control"), "no-store");
});
