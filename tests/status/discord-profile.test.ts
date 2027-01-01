import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import {
  DISCORD_PROFILE_TTL_MS,
  activityIcon,
  isDiscordProfileFresh,
  loadDiscordProfile,
  normalizeActivities,
  normalizeDiscord,
} from "../../lib/status/discord-profile";
import {
  clearDiscordProfileCache,
  getDiscordProfileSnapshot,
  rememberDiscordProfile,
  subscribeDiscordProfile,
} from "../../lib/status/discord-profile-cache";

function installStorage(context: TestContext) {
  const entries = new Map<string, string>();
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => entries.get(key) ?? null,
      setItem: (key: string, value: string) => entries.set(key, value),
    },
  });
  context.after(() => {
    clearDiscordProfileCache();
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else Reflect.deleteProperty(globalThis, "localStorage");
  });
  clearDiscordProfileCache();
  return entries;
}

const profile = {
  username: "hn3yy",
  displayName: "Hanami",
  globalName: "Hanami",
  avatar: "https://cdn.discordapp.com/avatars/1/a.webp",
  status: "dnd",
};

test("discord profiles normalize the live and status-route envelopes", () => {
  assert.deepEqual(normalizeDiscord({ success: true, data: profile }), profile);
  assert.deepEqual(
    normalizeDiscord({ discord: { success: true, data: profile } }),
    profile,
  );
  assert.equal(normalizeDiscord({ success: false }), null);
  assert.equal(
    isDiscordProfileFresh(Date.now() - DISCORD_PROFILE_TTL_MS),
    false,
  );
  assert.equal(isDiscordProfileFresh(Date.now() - 1_000), true);
});

test("the status only counts while a Discord client is connected", () => {
  const status = (flags: Record<string, boolean>) =>
    normalizeDiscord({ success: true, data: { ...profile, ...flags } })?.status;
  assert.equal(status({ mobile: false, desktop: true, web: false }), "dnd");
  assert.equal(status({ mobile: true, desktop: false, web: false }), "dnd");
  assert.equal(status({ mobile: false, desktop: false, web: true }), "dnd");
  assert.equal(
    status({ mobile: false, desktop: false, web: false }),
    "offline",
  );
  // Without any client flags (e.g. a cached profile) the status is kept.
  assert.equal(status({}), "dnd");
});

test("the Server Tag comes from primaryGuild with a 32px badge URL", () => {
  const primaryGuild = {
    identityGuildId: "826970371261464626",
    identityEnabled: true,
    tag: "暁山瑞希",
    badge: "6ec4f917c553b2bee55c1777da752071",
  };
  const parsed = normalizeDiscord({
    success: true,
    data: { ...profile, primaryGuild },
  });
  assert.deepEqual(parsed?.serverTag, {
    tag: "暁山瑞希",
    badge:
      "https://cdn.discordapp.com/clan-badges/826970371261464626/6ec4f917c553b2bee55c1777da752071.png?size=32",
  });
  // A cached (already normalized) profile keeps its tag.
  assert.deepEqual(normalizeDiscord(parsed)?.serverTag, parsed?.serverTag);
  // Hidden tags, and parts that don't belong in a URL, are dropped.
  assert.equal(
    normalizeDiscord({
      data: {
        ...profile,
        primaryGuild: { ...primaryGuild, identityEnabled: false },
      },
    })?.serverTag,
    undefined,
  );
  assert.deepEqual(
    normalizeDiscord({
      data: { ...profile, primaryGuild: { ...primaryGuild, badge: "../x" } },
    })?.serverTag,
    { tag: "暁山瑞希" },
  );
  assert.equal(
    normalizeDiscord({ data: { ...profile, primaryGuild: null } })?.serverTag,
    undefined,
  );
});

test("a stored profile renders immediately and refreshes once a day", async (context) => {
  const entries = installStorage(context);
  const fetchMock = context.mock.method(globalThis, "fetch", async () =>
    Response.json({ discord: { data: profile }, updatedAt: Date.now() }),
  );
  entries.set(
    "ryn:discord-profile:v2",
    JSON.stringify({ profile, savedAt: Date.now() - 60_000 }),
  );
  assert.equal(getDiscordProfileSnapshot()?.displayName, "Hanami");
  const unsubscribe = subscribeDiscordProfile(() => {});
  assert.equal(fetchMock.mock.calls.length, 0);
  unsubscribe();

  clearDiscordProfileCache();
  entries.set(
    "ryn:discord-profile:v2",
    JSON.stringify({
      profile: { ...profile, displayName: "Old" },
      savedAt: Date.now() - DISCORD_PROFILE_TTL_MS - 1_000,
    }),
  );
  assert.equal(getDiscordProfileSnapshot()?.displayName, "Old");
  let seen = "";
  const stop = subscribeDiscordProfile(() => {
    seen = getDiscordProfileSnapshot()?.displayName ?? "";
  });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(fetchMock.mock.calls.length, 1);
  assert.equal(fetchMock.mock.calls[0].arguments[0], "/api/status");
  assert.equal(seen, "Hanami");
  assert.equal(getDiscordProfileSnapshot()?.displayName, "Hanami");
  stop();

  clearDiscordProfileCache();
  fetchMock.mock.mockImplementation(async () => {
    throw new Error("offline");
  });
  entries.set(
    "ryn:discord-profile:v2",
    JSON.stringify({
      profile,
      savedAt: Date.now() - DISCORD_PROFILE_TTL_MS - 1_000,
    }),
  );
  getDiscordProfileSnapshot();
  const again = subscribeDiscordProfile(() => {});
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(getDiscordProfileSnapshot()?.username, "hn3yy");
  again();
});

test("server profile is kept for a day without another request", async (context) => {
  installStorage(context);
  const fetchMock = context.mock.method(globalThis, "fetch", async () => {
    throw new Error("should not fetch");
  });
  rememberDiscordProfile(profile, Date.now());
  const unsubscribe = subscribeDiscordProfile(() => {});
  assert.equal(fetchMock.mock.calls.length, 0);
  assert.equal(getDiscordProfileSnapshot()?.displayName, "Hanami");
  unsubscribe();
});

test("upstream profile load keeps the response time", async (context) => {
  context.mock.method(globalThis, "fetch", async () =>
    Response.json(
      { success: true, data: profile },
      { headers: { date: "Tue, 18 Nov 2025 00:00:00 GMT" } },
    ),
  );
  context.after(() => clearDiscordProfileCache());
  const loaded = await loadDiscordProfile();
  assert.equal(loaded?.profile.username, "hn3yy");
  assert.equal(loaded?.updatedAt, Date.parse("Tue, 18 Nov 2025 00:00:00 GMT"));
});

const liveActivities = {
  status: "dnd",
  desktop: true,
  activities: [
    {
      name: "OneClient",
      type: "Playing",
      details: "Idle",
      state: "In the launcher",
      applicationId: "1426999264633946334",
      icon: "1447419665352491110",
      timestamps: { start: 1797531367000, end: null },
    },
    {
      name: "YouTube",
      type: "Watching",
      details: "Watching a video",
      state: null,
      applicationId: "463097721130188830",
      icon: "mp:external/abc/https/cdn.rcd.gg/logo.png",
      timestamps: null,
    },
  ],
};

test("normalizeActivities reads live activities and turns icons into URLs", () => {
  assert.deepEqual(normalizeActivities(liveActivities), [
    {
      key: "1426999264633946334:0",
      name: "OneClient",
      type: "Playing",
      details: "Idle",
      state: "In the launcher",
      icon: "https://cdn.discordapp.com/app-assets/1426999264633946334/1447419665352491110.png",
      start: 1797531367000,
    },
    {
      key: "463097721130188830:1",
      name: "YouTube",
      type: "Watching",
      details: "Watching a video",
      state: "",
      icon: "https://media.discordapp.net/external/abc/https/cdn.rcd.gg/logo.png",
      start: 0,
    },
  ]);
});

test("normalizeActivities shows nothing offline and skips unnamed or unknown activities", () => {
  assert.deepEqual(
    normalizeActivities({ ...liveActivities, desktop: false }),
    [],
  );
  assert.deepEqual(
    normalizeActivities({
      status: "online",
      activities: [
        { name: "", type: "Playing" },
        { name: "Thing", type: "Unknown" },
        "junk",
      ],
    }),
    [],
  );
  assert.deepEqual(normalizeActivities(null), []);
});

test("activityIcon keeps only CDN URLs, asset ids and proxied images", () => {
  assert.equal(
    activityIcon("https://cdn.discordapp.com/x.png", ""),
    "https://cdn.discordapp.com/x.png",
  );
  assert.equal(activityIcon("spotify:abc", "1"), "");
  assert.equal(activityIcon("https://evil.example/x.png", "1"), "");
  assert.equal(activityIcon("123", "not-an-id"), "");
});
