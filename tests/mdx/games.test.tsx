import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import Game, { gameUrl } from "../../components/mdx/game";
import {
  foldName,
  parseGameQuery,
  resolveGame,
  type GameInfo,
} from "../../lib/games";
import { GET } from "../../app/api/game/route";

const json = (body: unknown) =>
  new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
  });

const STEAM_SEARCH = {
  items: [
    { id: 1, name: "Celeste Sound Test" },
    { id: 504230, name: "Celeste™" },
  ],
};

const STEAM_DETAILS = {
  504230: {
    success: true,
    data: {
      name: "Celeste",
      short_description: "Help Madeline &quot;survive&quot; her inner demons.",
      header_image: "https://example.test/header.jpg",
      release_date: { date: "25 Jan, 2018" },
      developers: ["Maddy Makes Games Inc."],
      publishers: ["Maddy Makes Games Inc."],
      genres: [{ description: "Action" }, { description: "Indie" }],
      platforms: { windows: true, mac: true, linux: false },
      metacritic: { score: 88, url: "https://example.test/mc" },
      website: "http://www.celestegame.com",
    },
  },
};

/** Steam answers; IGDB and RAWG answer only when their keys are set. */
function mockDatabases(t: TestContext) {
  return t.mock.method(
    globalThis,
    "fetch",
    async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("storesearch")) return json(STEAM_SEARCH);
      if (url.includes("appdetails")) return json(STEAM_DETAILS);
      if (url.includes("id.twitch.tv"))
        return json({ access_token: "token", expires_in: 3600 });
      if (url.includes("api.igdb.com"))
        return json([
          {
            name: "Celeste",
            slug: "celeste",
            url: "https://www.igdb.com/games/celeste",
            summary: "A platformer about climbing a mountain.",
            first_release_date: 1516838400,
            total_rating: 91.6,
            cover: { image_id: "co3byy" },
            genres: [{ name: "Platform" }],
            platforms: [
              { name: "PC (Microsoft Windows)" },
              { name: "Nintendo Switch" },
            ],
            involved_companies: [
              {
                developer: true,
                publisher: false,
                company: { name: "Maddy Makes Games" },
              },
            ],
          },
        ]);
      if (url.includes("api.rawg.io/api/games?"))
        return json({ results: [{ slug: "celeste", name: "Celeste" }] });
      if (url.includes("api.rawg.io/api/games/celeste"))
        return json({
          name: "Celeste",
          slug: "celeste",
          description_raw: "First paragraph.\n\nA long second one.",
          released: "2018-01-25",
          background_image: "https://example.test/rawg.jpg",
          developers: [{ name: "Matt Makes Games" }],
          publishers: [],
          genres: [{ name: "Platformer" }],
          platforms: [{ platform: { name: "PC" } }],
          metacritic: 92,
        });
      return new Response("not found", { status: 404 });
    },
  );
}

function withKeys(
  keys: Record<string, string | undefined>,
  run: () => Promise<void>,
) {
  const before = Object.fromEntries(
    Object.keys(keys).map((key) => [key, process.env[key]]),
  );
  Object.assign(process.env, keys);
  for (const [key, value] of Object.entries(keys))
    if (value === undefined) delete process.env[key];
  return run().finally(() => {
    for (const [key, value] of Object.entries(before))
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
  });
}

const NO_KEYS = {
  IGDB_CLIENT_ID: undefined,
  IGDB_CLIENT_SECRET: undefined,
  RAWG_API_KEY: undefined,
};

test("without keys, a game comes from Steam alone, matched by name", async (t) => {
  mockDatabases(t);
  await withKeys(NO_KEYS, async () => {
    const game = (await resolveGame({ name: "celeste" })) as GameInfo;
    assert.equal(game.name, "Celeste");
    assert.equal(game.summary, 'Help Madeline "survive" her inner demons.');
    assert.equal(game.released, "2018-01-25");
    assert.deepEqual(game.platforms, ["Windows", "macOS"]);
    assert.deepEqual(game.rating, {
      source: "Metacritic",
      score: 88,
      url: "https://example.test/mc",
    });
    assert.match(game.icon ?? "", /\/504230\/library_600x900\.jpg$/);
    assert.deepEqual(game.links, [
      { source: "Steam", url: "https://store.steampowered.com/app/504230" },
    ]);
  });
});

test("with keys, IGDB leads, then RAWG, then Steam, each linked", async (t) => {
  mockDatabases(t);
  await withKeys(
    { IGDB_CLIENT_ID: "id", IGDB_CLIENT_SECRET: "secret", RAWG_API_KEY: "key" },
    async () => {
      const game = (await resolveGame({ name: "Celeste" })) as GameInfo;
      assert.equal(game.summary, "A platformer about climbing a mountain.");
      assert.deepEqual(game.developers, ["Maddy Makes Games"]);
      assert.deepEqual(game.platforms, [
        "PC (Microsoft Windows)",
        "Nintendo Switch",
      ]);
      // IGDB's square crop for the icon, Steam's header for the banner.
      assert.equal(
        game.icon,
        "https://images.igdb.com/igdb/image/upload/t_thumb_2x/co3byy.jpg",
      );
      assert.equal(game.banner, "https://example.test/header.jpg");
      // A Metacritic score wins over IGDB's own rating.
      assert.equal(game.rating?.source, "Metacritic");
      assert.deepEqual(
        game.links.map((link) => link.source),
        ["IGDB", "RAWG", "Steam"],
      );
    },
  );
});

test("a Steam id alone names the game for the other databases", async (t) => {
  const fetch = mockDatabases(t);
  await withKeys({ ...NO_KEYS, RAWG_API_KEY: "key" }, async () => {
    const game = (await resolveGame({ steam: "504230" })) as GameInfo;
    assert.equal(game.name, "Celeste");
    assert.deepEqual(
      game.links.map((link) => link.source),
      ["RAWG", "Steam"],
    );
    // RAWG was searched by Steam's name; Steam itself wasn't searched.
    const urls = fetch.mock.calls.map((call) => String(call.arguments[0]));
    assert.ok(urls.some((url) => url.includes("search=Celeste")));
    assert.ok(!urls.some((url) => url.includes("storesearch")));
  });
});

test("an unknown game, or databases that fail, give nothing", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("down", { status: 503 }),
  );
  await withKeys(NO_KEYS, async () => {
    assert.equal(await resolveGame({ name: "Celeste" }), null);
  });
});

test("the route checks its query and answers with cacheable JSON", async (t) => {
  mockDatabases(t);
  await withKeys(NO_KEYS, async () => {
    const bad = await GET(new Request("https://site.test/api/game?steam=abc"));
    assert.equal(bad.status, 400);
    assert.equal(
      (await GET(new Request("https://site.test/api/game"))).status,
      400,
    );
    const good = await GET(
      new Request("https://site.test/api/game?name=Celeste"),
    );
    assert.equal(good.status, 200);
    assert.match(good.headers.get("Cache-Control") ?? "", /s-maxage=86400/);
    assert.equal(((await good.json()) as GameInfo).name, "Celeste");
  });
});

test("queries and names are normalized", () => {
  assert.equal(foldName("Celeste™"), "celeste");
  assert.deepEqual(parseGameQuery(new URLSearchParams("igdb=Celeste")), {
    name: undefined,
    steam: undefined,
    igdb: "celeste",
    rawg: undefined,
  });
  assert.ok("error" in parseGameQuery(new URLSearchParams("rawg=../x")));
  assert.equal(
    gameUrl({ name: "Hollow Knight", steam: 367520 }),
    "/api/game?name=Hollow+Knight&steam=367520",
  );
  assert.equal(gameUrl({}), null);
});

test("<Game> shows its name at once, with a placeholder icon while loading", () => {
  const html = renderToStaticMarkup(<Game name="Celeste" />);
  assert.match(
    html,
    /^<button [^>]*data-game="Celeste"[^>]*data-game-status="loading"/,
  );
  assert.match(
    html,
    /<svg[\s\S]*<\/svg><\/span><span[^>]*>Celeste<\/span><\/button>$/,
  );
  assert.match(
    renderToStaticMarkup(<Game steam="504230">my fave</Game>),
    />my fave<\/span>/,
  );
  assert.equal(renderToStaticMarkup(<Game />), "");
});
