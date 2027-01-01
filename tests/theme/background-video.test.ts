import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  backgroundVideoUrl,
  pinnedMvType,
  preloadBackgroundSelection,
  resolveBackgroundVideo,
  stripSlashes,
  isPjskArtist,
  stripFeat,
  configMatchesTrack,
  parseBackgroundConfig,
} from "../../lib/theme/background-video";
import { API_ORIGIN } from "../../lib/api-origin";

const cfg = (song: string, artists: string, t = "") =>
  JSON.stringify({ song, artists, pjsk_mvtype: t });

describe("parseBackgroundConfig", () => {
  test("reads a 2dmv selection", () => {
    const got = parseBackgroundConfig(
      cfg("DAYBREAK FRONTLINE", "MORE MORE JUMP!", "2dmv"),
    );
    assert.deepEqual(got, {
      song: "DAYBREAK FRONTLINE",
      artists: "MORE MORE JUMP!",
      mvType: "2dmv",
      offset: 0,
    });
  });
  test("normal song has an empty MV type", () => {
    const got = parseBackgroundConfig(cfg("Example Song", "Example Artist"));
    assert.deepEqual(got, {
      song: "Example Song",
      artists: "Example Artist",
      mvType: "",
      offset: 0,
    });
  });
  test("reads the intro offset", () => {
    const body = JSON.stringify({
      song: "A",
      artists: "B",
      pjsk_mvtype: "",
      offset: 3,
    });
    assert.equal((parseBackgroundConfig(body) as { offset: number }).offset, 3);
    const bad = JSON.stringify({ song: "A", artists: "B", offset: -1 });
    assert.equal(parseBackgroundConfig(bad), "invalid");
  });
  test("empty selection is null, malformed is invalid", () => {
    assert.equal(parseBackgroundConfig(cfg("", "")), null);
    for (const body of [
      "",
      "A:B:2dmv",
      "[]",
      cfg("A", "B", "4dmv"),
      cfg("A", ""),
    ])
      assert.equal(parseBackgroundConfig(body), "invalid");
  });
});

describe("configMatchesTrack", () => {
  const c = {
    song: "DAYBREAK FRONTLINE",
    artists: "MORE MORE JUMP!",
    mvType: "2dmv" as const,
    offset: 0,
  };
  test("matches case/width/punctuation-insensitively", () => {
    assert.ok(
      configMatchesTrack(c, "daybreak frontline", "MORE MORE JUMP!, 初音ミク"),
    );
    assert.ok(
      configMatchesTrack(
        c,
        "ＤＡＹＢＲＥＡＫ　ＦＲＯＮＴＬＩＮＥ",
        "more more jump",
      ),
    );
  });
  test("rejects unrelated tracks and partial titles", () => {
    assert.ok(!configMatchesTrack(c, "DAYBREAK", "MORE MORE JUMP!"));
    assert.ok(
      !configMatchesTrack(c, "DAYBREAK FRONTLINE (Remix)", "MORE MORE JUMP!"),
    );
    assert.ok(!configMatchesTrack(c, "DAYBREAK FRONTLINE", "Orangestar"));
  });
  test("handles Japanese and multiple artists", () => {
    const j = {
      song: "ロキ",
      artists: "みきとP、鏡音リン",
      mvType: "3dmv" as const,
      offset: 0,
    };
    assert.ok(configMatchesTrack(j, "ロキ", "鏡音リン, みきとP"));
    assert.ok(!configMatchesTrack(j, "ロキ", "みきとP"));
  });
});

describe("backgroundVideoUrl", () => {
  test("encodes params and omits pjsk for normal songs", () => {
    assert.equal(
      backgroundVideoUrl("Example", "Artist", ""),
      `${API_ORIGIN}/v3/background?songName=Example&artist=Artist`,
    );
    assert.equal(
      backgroundVideoUrl("DAYBREAK FRONTLINE", "MORE MORE JUMP!", "3dmv"),
      `${API_ORIGIN}/v3/background?songName=DAYBREAK%20FRONTLINE&artist=MORE%20MORE%20JUMP!&pjsk=3dmv`,
    );
    assert.ok(
      backgroundVideoUrl("ロキ & 夜", "A, B", "").includes(
        "songName=%E3%83%AD%E3%82%AD%20%26%20%E5%A4%9C&artist=A%2C%20B",
      ),
    );
  });
});

describe("stripFeat", () => {
  test("removes Spotify's Project SEKAI feature credits", () => {
    const title =
      "DAYBREAK FRONTLINE (feat. 小豆沢こはね&白石杏&東雲彰人&青柳冬弥&初音ミク)";
    assert.equal(stripFeat(title), "DAYBREAK FRONTLINE");
    assert.equal(stripFeat("Song - feat. Someone"), "Song");
    assert.equal(stripFeat("ロキ"), "ロキ");
    assert.equal(stripFeat("Feat"), "Feat");
  });
  test("a PJSK selection matches the feat. title", () => {
    const c = {
      song: "DAYBREAK FRONTLINE",
      artists: "Vivid BAD SQUAD",
      mvType: "2dmv" as const,
      offset: 0,
    };
    assert.ok(
      configMatchesTrack(
        c,
        "DAYBREAK FRONTLINE (feat. 小豆沢こはね&初音ミク)",
        "Vivid BAD SQUAD",
      ),
    );
  });
});

describe("isPjskArtist", () => {
  test("detects Project SEKAI units among the artists", () => {
    assert.ok(isPjskArtist("Vivid BAD SQUAD"));
    assert.ok(isPjskArtist("Orangestar, MORE MORE JUMP!"));
    assert.ok(isPjskArtist("25時、ナイトコードで。"));
    assert.ok(!isPjskArtist("Karu, Algorhythm Project"));
  });
});

test("slashes are removed from the requested title", () => {
  assert.equal(stripSlashes("D/N/A"), "DNA");
  assert.equal(stripSlashes("A ／ B"), "A B");
  assert.equal(stripSlashes("/"), "/");
  assert.match(backgroundVideoUrl("D/N/A", "Artist", ""), /songName=DNA&/);
});

describe("resolveBackgroundVideo without a chosen MV type", () => {
  const run = async (
    t: { mock: { method: typeof import("node:test").mock.method } },
    existing: string[],
  ) => {
    const heads: string[] = [];
    t.mock.method(
      globalThis,
      "fetch",
      async (url: string, init?: RequestInit) => {
        if (url.endsWith("/v3/usebg"))
          return Response.json({
            song: "Other",
            artists: "X",
            pjsk_mvtype: "",
          });
        heads.push(new URL(url).searchParams.get("pjsk") ?? "");
        assert.equal(init?.method, "HEAD");
        const type = new URL(url).searchParams.get("pjsk") ?? "";
        return new Response(null, {
          status: existing.includes(type) ? 200 : 404,
        });
      },
    );
    const result = await resolveBackgroundVideo(
      "Song (feat. A)",
      "Artist",
      new AbortController().signal,
    );
    return { pjsk: new URL(result!.src).searchParams.get("pjsk"), heads };
  };

  test("prefers the 3DMV, checking both at once", async (t) => {
    assert.deepEqual(await run(t, ["3dmv", "2dmv"]), {
      pjsk: "3dmv",
      heads: ["3dmv", "2dmv"],
    });
  });
  test("falls back to the 2DMV", async (t) => {
    assert.deepEqual(await run(t, ["2dmv"]), {
      pjsk: "2dmv",
      heads: ["3dmv", "2dmv"],
    });
  });
  test("then the plain video", async (t) => {
    assert.deepEqual(await run(t, []), { pjsk: null, heads: ["3dmv", "2dmv"] });
  });
});

describe("pinnedMvType", () => {
  const list = [
    { song: "DAYBREAK FRONTLINE", mvType: "2dmv" as const },
    { song: "Same Title", artist: "Leo/need", mvType: "3dmv" as const },
  ];
  test("matches the title without the feature credit, case or spacing", () => {
    assert.equal(
      pinnedMvType(
        "daybreak frontline (feat. 初音ミク)",
        "MORE MORE JUMP!",
        list,
      ),
      "2dmv",
    );
  });
  test("checks the artist only when one is given", () => {
    assert.equal(
      pinnedMvType("Same Title", "Orangestar, Leo/need", list),
      "3dmv",
    );
    assert.equal(pinnedMvType("Same Title", "Someone else", list), "");
    assert.equal(pinnedMvType("Other", "X", list), "");
  });
});

test("the selection fetched on arrival gives the first video its offset, once", async (t) => {
  let usebg = 0;
  const fetchMock = t.mock.method(globalThis, "fetch", async (url: string) => {
    if (url.endsWith("/v3/usebg")) {
      usebg++;
      return Response.json({
        song: "Song",
        artists: "Artist",
        pjsk_mvtype: "2dmv",
        offset: 12,
      });
    }
    throw new Error(`unexpected ${url}`);
  });
  // Fetched as the site loads, before any song is known…
  preloadBackgroundSelection();
  preloadBackgroundSelection();
  assert.equal(usebg, 1);
  // …and used by the first lookup without asking again.
  const first = await resolveBackgroundVideo(
    "Song",
    "Artist",
    new AbortController().signal,
  );
  assert.deepEqual(
    first && {
      offset: first.offset,
      pjsk: new URL(first.src).searchParams.get("pjsk"),
    },
    {
      offset: 12,
      pjsk: "2dmv",
    },
  );
  assert.equal(usebg, 1);
  // A later track change gets a fresh selection.
  await resolveBackgroundVideo("Song", "Artist", new AbortController().signal);
  assert.equal(usebg, 2);
  assert.equal(fetchMock.mock.callCount(), 2);
});
