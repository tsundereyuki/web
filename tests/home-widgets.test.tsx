import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import { createDocument } from "@mixmark-io/domino";
import { renderToStaticMarkup } from "react-dom/server";
import SiteSettingsProvider from "../components/settings/site-settings-provider";
import AgeCalculator, { ageText } from "../components/home/age-calculator";
import Home from "../views/home/home";
import { BIRTH_DATE } from "../lib/more/birthday";
import PortfolioNavbar from "../components/navbar/portfolio-navbar";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import SpotifyWidget from "../components/status/spotify-widget";
import usePortfolioStatus from "../hooks/use-portfolio-status";
import useTrackLyrics from "../hooks/use-track-lyrics";
import { normalizeSpotify } from "../lib/lyrics/spotify";
import type { DiscordProfile } from "../lib/status/status-types";

const { mock } = createRequire(import.meta.url)("bun:test");

test("the exact age is calculated in the first render", () => {
  const document = createDocument(
    renderToStaticMarkup(<AgeCalculator birthDate={BIRTH_DATE} />),
  );
  const button = document.querySelector("button.age-calculator");
  // Shown exact by default; the label is the readable number.
  assert.equal(button?.getAttribute("aria-pressed"), "true");
  assert.match(button?.getAttribute("aria-label") ?? "", /^[1-9]\d*\.\d{10}$/);
  assert.equal(
    document.querySelector("[data-slot='sliding-number'] .sr-only")
      ?.textContent,
    button?.getAttribute("aria-label"),
  );
});

test("the first age render uses the server timestamp rather than the client clock", () => {
  const document = createDocument(
    renderToStaticMarkup(
      <AgeCalculator
        birthDate="2000-01-01T00:00:00Z"
        initialNow={Date.UTC(2020, 0, 1)}
      />,
    ),
  );
  assert.equal(
    document.querySelector("button.age-calculator")?.getAttribute("aria-label"),
    "20.0000000000",
  );
});

test("the age can be shown as whole years only, without a click toggle", () => {
  const document = createDocument(
    renderToStaticMarkup(
      <AgeCalculator
        birthDate="2000-01-01T00:00:00Z"
        initialNow={Date.UTC(2020, 6, 2)}
        clickable={false}
        decimals={false}
      />,
    ),
  );
  assert.equal(document.querySelector("button"), null);
  assert.equal(
    document.querySelector(".age-calculator > .sr-only")?.textContent,
    "20",
  );
  assert.match(
    document
      .querySelector(".age-calculator [aria-hidden='true']")
      ?.getAttribute("style") ?? "",
    /max-width:\s*2ch/,
  );
});

test("a non-clickable age still shows the decimals", () => {
  const document = createDocument(
    renderToStaticMarkup(
      <AgeCalculator
        birthDate="2000-01-01T00:00:00Z"
        initialNow={Date.UTC(2020, 0, 1)}
        clickable={false}
      />,
    ),
  );
  assert.equal(document.querySelector("button"), null);
  assert.equal(
    document.querySelector(".age-calculator > .sr-only")?.textContent,
    "20.0000000000",
  );
});

test("the exact age has ten decimals", () => {
  assert.equal(
    ageText("2000-01-01T00:00:00Z", new Date(Date.UTC(2020, 0, 1))),
    "20.0000000000",
  );
  assert.match(
    ageText("2000-01-01T00:00:00Z", new Date(Date.UTC(2020, 6, 2))),
    /^20\.\d{10}$/,
  );
});

test("home removes duplicate social actions and shows Discord display name above username", (context) => {
  const original = usePortfolioStatus;
  let isPlaying = true;
  let spotifyLoading = false;
  let discord: DiscordProfile = {
    username: "handle",
    displayName: "Display Name",
    globalName: "Global Name",
    serverTag: {
      tag: "TAG",
      badge: "https://cdn.discordapp.com/clan-badges/1/abc.png?size=32",
    },
  };
  mock.module("../hooks/use-portfolio-status", () => ({
    default: () => ({
      discord,
      spotify: normalizeSpotify({
        isPlaying,
        title: "Song",
        artist: "Artist",
      }),
      spotifyLoading,
      spotifySyncedAt: 0,
      payload: { errors: {} },
    }),
  }));
  context.after(() =>
    mock.module("../hooks/use-portfolio-status", () => ({
      default: original,
    })),
  );
  const page = () =>
    createDocument(
      renderToStaticMarkup(
        <SiteSettingsProvider>
          <Home />
        </SiteSettingsProvider>,
      ),
    );
  const document = page();
  assert.doesNotMatch(document.querySelector("main")!.textContent!, /Hey, I’m/);
  assert.ok(!document.querySelector('[aria-label="Find me online"]'));
  assert.ok(!document.querySelector('a[href="https://github.com/rnnve"]'));
  assert.ok(!document.querySelector('a[href^="https://discord.com/users/"]'));
  const profile = document.querySelector('[aria-label="Discord profile"]')!;
  const about = document.querySelector("article")!;
  // The greeting comes from the bio's markdown.
  assert.equal(document.querySelectorAll("h1").length, 1);
  assert.equal(about.querySelector("h1")?.textContent, "hi, i'm yuki.");
  // The profile leads its column (activities go under it), then Spotify.
  const discordColumn = about.nextElementSibling?.firstElementChild;
  assert.equal(discordColumn?.firstElementChild, profile);
  assert.equal(
    discordColumn?.nextElementSibling?.getAttribute("aria-label"),
    "Live Spotify status",
  );

  const name = document.querySelector('[aria-label="Discord profile"] strong')!;
  assert.equal(name.textContent, "Display Name");
  // The name shares a row with the Server Tag; the handle is the next line.
  assert.equal(name.parentElement?.nextElementSibling?.textContent, "@handle");
  const tag = name.nextElementSibling!;
  assert.equal(tag.textContent, "TAG");
  assert.equal(
    tag.querySelector("img")?.getAttribute("src"),
    "https://cdn.discordapp.com/clan-badges/1/abc.png?size=32",
  );
  const navigation = createDocument(
    renderToStaticMarkup(
      <PathnameContext.Provider value="/">
        <SiteSettingsProvider>
          <PortfolioNavbar />
        </SiteSettingsProvider>
      </PathnameContext.Provider>,
    ),
  );
  assert.equal(
    navigation.querySelector('[aria-label="Live Spotify status"]'),
    null,
  );
  // Social links moved from the header to /?tab=more&page=socials.
  assert.equal(navigation.querySelector('[aria-label="Social links"]'), null);
  discord = { username: "handle", globalName: "Global Name" };
  assert.equal(
    page().querySelector('[aria-label="Discord profile"] strong')?.textContent,
    "Global Name",
  );
  discord = { username: "handle" };
  assert.equal(
    page().querySelector('[aria-label="Discord profile"] strong')?.textContent,
    "handle",
  );
  isPlaying = false;
  assert.ok(!page().querySelector('[aria-label="Live Spotify status"]'));
  assert.ok(page().querySelector('[aria-label="Discord profile"]'));
  isPlaying = true;
  spotifyLoading = true;
  assert.ok(!page().querySelector('[aria-label="Live Spotify status"]'));
  spotifyLoading = false;
  assert.ok(page().querySelector('[aria-label="Live Spotify status"]'));
});

test("lyrics preload and keep highlights for two seconds before clearing long gaps", (context) => {
  const original = useTrackLyrics;
  mock.module("../hooks/use-track-lyrics", () => ({
    default: () => ({
      loading: false,
      error: false,
      lyrics: {
        instrumental: false,
        lines: [
          { time: 1000, endTime: 2000, text: "First line" },
          { time: 6000, endTime: 7000, text: "Second line" },
          { time: 11000, endTime: 12000, text: "Third line" },
        ],
      },
    }),
  }));
  context.after(() =>
    mock.module("../hooks/use-track-lyrics", () => ({ default: original })),
  );
  const widget = (progress: number) =>
    createDocument(
      renderToStaticMarkup(
        <SiteSettingsProvider>
          <SpotifyWidget
            compact
            spotify={normalizeSpotify({
              isPlaying: true,
              title: "Song",
              artist:
                "An exceptionally long artist name that must remain readable",
              duration: 20000,
              progress,
            })}
          />
        </SiteSettingsProvider>,
      ),
    );
  const before = widget(0);
  assert.deepEqual(
    Array.from(before.querySelectorAll("p[title]")).map(
      (line) => line.textContent,
    ),
    ["First line", "Second line", "Third line"],
  );
  assert.ok(!before.querySelector('p[aria-current="true"]'));
  assert.doesNotMatch(before.body.textContent!, /Listening/);
  const track = before.getElementById("spotify-widget-title")!.parentElement!
    .parentElement!;
  const preview = before.querySelector("p[data-center]")!.parentElement;
  assert.equal(track.nextElementSibling, preview);
  assert.equal(
    track.lastElementChild?.querySelector("svg")?.getAttribute("aria-hidden"),
    "true",
  );
  const during = widget(6500);
  assert.deepEqual(
    Array.from(during.querySelectorAll("p[title]")).map(
      (line) => line.textContent,
    ),
    ["First line", "Second line", "Third line"],
  );
  assert.equal(
    during.querySelector('p[aria-current="true"]')?.textContent,
    "Second line",
  );
  assert.equal(
    before.querySelector(
      'a[title="An exceptionally long artist name that must remain readable"]',
    )?.textContent,
    "An exceptionally long artist name that must remain readable",
  );
  assert.equal(
    widget(1500).querySelector('p[aria-current="true"]')?.textContent,
    "First line",
  );
  for (const progress of [2000, 2500, 3999]) {
    assert.equal(
      widget(progress).querySelector('p[aria-current="true"]')?.textContent,
      "First line",
    );
  }
  for (const progress of [4000, 5000, 5999, 9000, 10000, 14000, 16000]) {
    const document = widget(progress);
    assert.ok(
      document.querySelector("p[data-center]"),
      `${progress}: preview stays visible`,
    );
    assert.ok(
      !document.querySelector('p[aria-current="true"]'),
      `${progress}: no highlight during silence`,
    );
  }
  assert.equal(
    widget(6000).querySelector('p[aria-current="true"]')?.textContent,
    "Second line",
  );
  assert.equal(
    widget(11000).querySelector('p[aria-current="true"]')?.textContent,
    "Third line",
  );
  assert.equal(
    widget(1250).querySelector('p[aria-current="true"]')?.textContent,
    "First line",
  );
});

test("the playing song's title leaves out its feature credit", () => {
  const document = createDocument(
    renderToStaticMarkup(
      <SiteSettingsProvider>
        <SpotifyWidget
          compact
          spotify={normalizeSpotify({
            isPlaying: true,
            title: "DAYBREAK FRONTLINE (feat. Hatsune Miku)",
            artist: "Leo/need",
            duration: 20000,
            progress: 0,
          })}
        />
      </SiteSettingsProvider>,
    ),
  );
  const title = document.getElementById("spotify-widget-title")!;
  assert.equal(title.querySelector("a")?.textContent, "DAYBREAK FRONTLINE");
  assert.doesNotMatch(title.textContent!, /feat\./);
});
