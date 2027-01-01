import assert from "node:assert/strict";
import { test } from "node:test";
import {
  activeLyricIndex,
  lyricsQuery,
  normalizeLyrics,
  preparePreviewLyrics,
} from "../../lib/lyrics/lyrics";
import { normalizeSpotify } from "../../lib/lyrics/spotify";
import { GET } from "../../app/api/lyrics/route";

test("the preview preserves vocal end times and clears highlights in silent gaps", () => {
  const lines = preparePreviewLyrics([
    { time: 1000, endTime: 1500, text: "♪ First" },
    { time: 2000, text: "🎶" },
    { time: 3000, text: "" },
    { time: 4000, endTime: 4500, text: "Second ♫" },
  ]);
  const current = (ms: number) => lines[activeLyricIndex(lines, ms)]?.text;
  assert.equal(current(999), undefined);
  assert.equal(current(1000), "First");
  assert.equal(current(1499), "First");
  assert.equal(current(1500), undefined);
  assert.equal(current(3999), undefined);
  assert.equal(current(4000), "Second");
  assert.equal(current(4499), "Second");
  assert.equal(current(4500), undefined);
  assert.equal(current(8000), undefined);
  assert.equal(current(2000), undefined);
  assert.equal(current(1250), "First");
  assert.equal(lines[0].endTime, 1500);
});

test("the widget and full viewer use the same track signature without playback progress", () => {
  const track = normalizeSpotify({
    isPlaying: true,
    title: "Song",
    artist: "Artist",
    album: "Album",
    duration: 180_000,
    url: "https://open.spotify.com/track/1QV6tiMFM6fSOKOGLMHYYg",
    progress: 1000,
  });
  const query = lyricsQuery(track);
  assert.equal(lyricsQuery({ ...track, progress: 10_000 }), query);
  assert.equal(
    new URLSearchParams(query).get("spotifyId"),
    "1QV6tiMFM6fSOKOGLMHYYg",
  );
  assert.equal(new URLSearchParams(query).get("duration"), "180");
  assert.equal(lyricsQuery({ ...track, isPlaying: false }), "");
});

const v3 = {
  success: true,
  data: {
    provider: "lrclib",
    attribution: { provider: "LRCLIB", url: "https://lrclib.net" },
    type: "syllable",
    synced: true,
    instrumental: false,
    lines: [
      { startTime: 2000, endTime: 3000, text: "Second", syllables: [] },
      { startTime: 1000, endTime: 2000, text: "First", syllables: [] },
      { startTime: "bad", text: "Dropped" },
    ],
    lrc: "[00:01.00] First\n[00:02.00] Second",
    plain: "First\nSecond",
  },
};

test("v3 lyrics responses become sorted timed lines", () => {
  assert.deepEqual(normalizeLyrics(v3), {
    provider: "lrclib",
    type: "syllable",
    synced: true,
    instrumental: false,
    lines: [
      { time: 1000, endTime: 2000, text: "First" },
      { time: 2000, endTime: 3000, text: "Second" },
    ],
    plain: "First\nSecond",
    attribution: { provider: "LRCLIB", url: "https://lrclib.net" },
  });
  assert.deepEqual(
    normalizeLyrics({ ...v3, data: { ...v3.data, synced: false } })?.lines,
    [],
  );
  assert.equal(normalizeLyrics({ success: false, error: "No lyrics" }), null);
  assert.equal(normalizeLyrics(null), null);
});

test("Lyrics endpoint validates input before contacting the API", async (context) => {
  const mock = context.mock.method(globalThis, "fetch", async () =>
    Response.json(v3),
  );
  for (const query of [
    "",
    "songName=Song",
    "songName=Song&artist=Artist&duration=NaN",
    "songName=Song&artist=Artist&duration=0",
    "songName=Song&artist=Artist&duration=3601",
    "songName=Song&artist=Artist&spotifyId=invalid",
  ]) {
    const result = await GET(
      new Request(`https://example.com/api/lyrics?${query}`),
    );
    assert.equal(result.status, 400);
  }
  assert.equal(mock.mock.calls.length, 0);
});

const card =
  "https://example.com/api/lyrics?songName=Song&artist=Artist&album=Album&duration=180&spotifyId=1QV6tiMFM6fSOKOGLMHYYg";
const playing = (spotifyId: string, extra: object = v3) =>
  Response.json({
    ...extra,
    query: { songName: "Song", artist: "Artist", spotifyId },
  });

test("Lyrics endpoint lets /v3/lyrics autoget the Spotify track", async (context) => {
  const mock = context.mock.method(globalThis, "fetch", async () =>
    playing("1QV6tiMFM6fSOKOGLMHYYg"),
  );
  const result = await GET(new Request(card));
  assert.equal(result.status, 200);
  assert.equal((await result.json()).lyrics.lines.length, 2);
  assert.equal(mock.mock.calls.length, 1);
  const call = mock.mock.calls[0].arguments as unknown as [string, RequestInit];
  assert.equal(call[0], "https://api.yktn.moe/v3/lyrics");
  assert.equal(call[1].cache, "no-store");
});

test("Lyrics endpoint never passes on lyrics for a different song", async (context) => {
  const ids = ["4uLU6hMCjMI75M1A2tKUQC", "1QV6tiMFM6fSOKOGLMHYYg"];
  const mock = context.mock.method(globalThis, "fetch", async () =>
    playing(ids.shift() ?? "4uLU6hMCjMI75M1A2tKUQC"),
  );
  const caughtUp = await GET(new Request(card));
  assert.equal(caughtUp.status, 200);
  assert.equal(mock.mock.calls.length, 2);
  const movedOn = await GET(new Request(card));
  assert.equal(movedOn.status, 503);
  assert.equal(movedOn.headers.get("Retry-After"), "3");
  assert.equal(mock.mock.calls.length, 5);
});

test("Lyrics endpoint handles missing, throttled, and malformed responses", async (context) => {
  const mock = context.mock.method(globalThis, "fetch", async () =>
    Response.json(
      {
        success: false,
        error: "No lyrics found for this song",
        query: { songName: "song", artist: "ARTIST" },
      },
      { status: 404 },
    ),
  );
  const request = () =>
    new Request("https://example.com/api/lyrics?songName=Song&artist=Artist");
  assert.deepEqual(await (await GET(request())).json(), { lyrics: null });
  for (const status of [429, 503]) {
    mock.mock.mockImplementation(
      async () =>
        new Response("busy", { status, headers: { "Retry-After": "120" } }),
    );
    const response = await GET(request());
    assert.equal(response.status, status);
    assert.equal(response.headers.get("Retry-After"), "120");
    assert.equal(response.headers.get("Cache-Control"), "no-store");
  }
  mock.mock.mockImplementation(async () =>
    Response.json({ query: { songName: "Song", artist: "Artist" } }),
  );
  assert.equal((await GET(request())).status, 502);
  mock.mock.mockImplementation(async () => {
    throw new Error("offline");
  });
  assert.equal((await GET(request())).status, 502);
});

test("blank lines end the preceding preview line without highlighting the silence", () => {
  const lines = preparePreviewLyrics([
    { time: 1000, text: "First" },
    { time: 2000, text: "♫" },
    { time: 4000, text: "Second" },
  ]);
  assert.equal(lines[0].endTime, 2000);
  assert.equal(activeLyricIndex(lines, 1999), 0);
  assert.equal(activeLyricIndex(lines, 2000), -1);
  assert.equal(activeLyricIndex(lines, 3999), -1);
  assert.equal(activeLyricIndex(lines, 4000), 1);
});

test("highlight grace lasts two seconds but never delays the next line", () => {
  const lines = [
    { time: 1000, endTime: 2000, text: "First" },
    { time: 6000, endTime: 7000, text: "Second" },
    { time: 8000, endTime: 8500, text: "Third" },
  ];
  assert.equal(activeLyricIndex(lines, 999, 2000), -1);
  assert.equal(activeLyricIndex(lines, 2000, 2000), 0);
  assert.equal(activeLyricIndex(lines, 3999, 2000), 0);
  assert.equal(activeLyricIndex(lines, 4000, 2000), -1);
  assert.equal(activeLyricIndex(lines, 5999, 2000), -1);
  assert.equal(activeLyricIndex(lines, 6000, 2000), 1);
  assert.equal(activeLyricIndex(lines, 7999, 2000), 1);
  assert.equal(activeLyricIndex(lines, 8000, 2000), 2);
  assert.equal(activeLyricIndex(lines, 10499, 2000), 2);
  assert.equal(activeLyricIndex(lines, 10500, 2000), -1);
  assert.equal(activeLyricIndex(lines, 1250, 2000), 0);
});

test("a notice in place of lyrics counts as instrumental", () => {
  const instrumental = (...texts: string[]) =>
    normalizeLyrics({
      success: true,
      data: {
        synced: true,
        lines: texts.map((text, i) => ({ startTime: i * 1000, text })),
      },
    })?.instrumental;
  for (const notice of [
    "纯音乐，请欣赏",
    "纯音乐,请您欣赏",
    "純音樂，請欣賞",
    "【纯音乐 请欣赏。】",
    "此歌曲为没有填词的纯音乐，请您欣赏",
    "暂无歌词",
  ])
    assert.equal(instrumental(notice), true, notice);
  assert.equal(instrumental("作曲 : 某人", "纯音乐，请欣赏"), true);
  assert.equal(instrumental("我只想听纯音乐和你说话", "第二句"), false);
  assert.equal(
    normalizeLyrics({
      success: true,
      data: { synced: false, plain: "纯音乐，请欣赏" },
    })?.instrumental,
    true,
  );
});
