import { API_ORIGIN } from "../api-origin";
import { isRecord } from "../json";
import { PJSK_MV_TYPES } from "./pjsk-mv-types";

export type MvType = "" | "2dmv" | "3dmv";
export type BackgroundConfig = {
  song: string;
  artists: string;
  mvType: MvType;
  /** Seconds to skip at the start (an intro); 0 when not set. */
  offset: number;
};

/**
 * Reads the `/v3/usebg` body: `{ "song", "artists", "pjsk_mvtype", "offset" }`.
 * Returns "invalid" for a malformed body, null for an empty selection
 * (custom backgrounds off), else the selection.
 */
export function parseBackgroundConfig(
  body: string,
): BackgroundConfig | null | "invalid" {
  let data: unknown;
  try {
    data = JSON.parse(body);
  } catch {
    return "invalid";
  }
  if (!isRecord(data)) return "invalid";
  const song = typeof data.song === "string" ? data.song.trim() : "";
  const artists = typeof data.artists === "string" ? data.artists.trim() : "";
  const raw =
    typeof data.pjsk_mvtype === "string"
      ? data.pjsk_mvtype.trim().toLowerCase()
      : "";
  if (raw !== "" && raw !== "2dmv" && raw !== "3dmv") return "invalid";
  const offset = data.offset ?? 0;
  if (typeof offset !== "number" || !(offset >= 0 && offset <= 3600))
    return "invalid";
  if (!song && !artists) return null;
  if (!song || !artists) return "invalid";
  return { song, artists, mvType: raw, offset };
}

/** NFKC, lowercase, punctuation/symbols and whitespace removed: "MORE MORE JUMP!" → "moremorejump". */
export function normalizeMeta(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\p{P}\p{S}\s]+/gu, "");
}

/**
 * Removes a feature credit, as Spotify adds to Project SEKAI songs:
 * "DAYBREAK FRONTLINE (feat. 小豆沢こはね&初音ミク)" → "DAYBREAK FRONTLINE".
 */
export function stripFeat(title: string): string {
  const cleaned = title
    .replace(
      /\s*[(（[［【]\s*(?:feat\.?|ft\.?|featuring|with|cv[.:：]?)\s+[^)）\]］】]*[)）\]］】]/giu,
      "",
    )
    .replace(/\s+[-–—]?\s*(?:feat\.?|ft\.?|featuring)\s+.+$/iu, "")
    .replace(/\s+/gu, " ")
    .trim();
  return cleaned || title.trim();
}

// Project SEKAI's units and virtual singers, as Spotify credits them.
const PJSK_ARTISTS = [
  "Leo/need",
  "MORE MORE JUMP!",
  "Vivid BAD SQUAD",
  "ワンダーランズ×ショウタイム",
  "25時、ナイトコードで。",
  "バーチャル・シンガー",
].map(normalizeMeta);

/** Whether a Project SEKAI unit is among the artists. */
export function isPjskArtist(artist: string): boolean {
  // Spotify joins artists with ", "; unit names themselves contain "、" and "/".
  const names = new Set(artist.split(/\s*,\s*/).map(normalizeMeta));
  return PJSK_ARTISTS.some((unit) => names.has(unit));
}

function artistSet(value: string): Set<string> {
  return new Set(
    value
      .split(/\s*(?:,|、|&|＆|;|\/|×| x | feat\.? | ft\.? )\s*/i)
      .map(normalizeMeta)
      .filter(Boolean),
  );
}

/**
 * Whether the configured song is the one playing: the full titles, without
 * feature credits, must be equal after normalization (no partial matches),
 * and every configured artist must be among the track's artists.
 */
export function configMatchesTrack(
  config: BackgroundConfig,
  title: string,
  artist: string,
): boolean {
  const song = normalizeMeta(config.song);
  if (!song || song !== normalizeMeta(stripFeat(title))) return false;
  const wanted = artistSet(config.artists);
  const playing = artistSet(artist);
  if (!wanted.size) return false;
  for (const name of wanted) if (!playing.has(name)) return false;
  return true;
}

/** Removes slashes from a title, so "D/N/A" is requested as "DNA". */
export function stripSlashes(title: string): string {
  return (
    title
      .replace(/[/／\\]/gu, "")
      .replace(/\s+/gu, " ")
      .trim() || title
  );
}

export function backgroundVideoUrl(
  songName: string,
  artist: string,
  mvType: MvType,
): string {
  const query =
    `songName=${encodeURIComponent(stripSlashes(songName))}` +
    `&artist=${encodeURIComponent(artist)}` +
    (mvType ? `&pjsk=${mvType}` : "");
  return `${API_ORIGIN}/v3/background?${query}`;
}

/** A slow API falls back to the still background instead of waiting forever. */
const LOOKUP_TIMEOUT_MS = 5000;

function withTimeout(signal: AbortSignal | undefined, ms: number): AbortSignal {
  // By hand rather than AbortSignal.any(), which Safari only has from 17.4.
  const controller = new AbortController();
  const abort = () => controller.abort(signal?.reason);
  if (signal?.aborted) abort();
  signal?.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(
    () => controller.abort(new DOMException("Timed out", "TimeoutError")),
    ms,
  );
  controller.signal.addEventListener("abort", () => clearTimeout(timer));
  return controller.signal;
}

type Selection = BackgroundConfig | null | "invalid";

async function fetchSelection(signal?: AbortSignal): Promise<Selection> {
  const res = await fetch(`${API_ORIGIN}/v3/usebg`, {
    signal: withTimeout(signal, LOOKUP_TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) return "invalid";
  return parseBackgroundConfig(await res.text());
}

/** The selection fetched when the visitor arrived, until a lookup uses it. */
let preloaded: Promise<Selection> | null = null;

/**
 * Starts fetching `/v3/usebg` as soon as the site loads, before Spotify says
 * what's playing, so the first video already knows its MV type and intro
 * offset. Safe to call more than once.
 */
export function preloadBackgroundSelection() {
  preloaded ??= fetchSelection().catch(() => "invalid" as const);
}

/** The preloaded selection (once), or a fresh one for later track changes. */
async function takeSelection(signal: AbortSignal): Promise<Selection> {
  const early = preloaded;
  preloaded = null;
  if (!early) return fetchSelection(signal);
  const selection = await early;
  signal.throwIfAborted();
  return selection;
}

/**
 * Fetches the latest selection and resolves the video for this track, or null
 * (keep the default background) when `/v3/usebg` fails or is malformed. The
 * custom MV type and intro offset apply only when the selection is this song.
 */
export async function resolveBackgroundVideo(
  title: string,
  artist: string,
  signal: AbortSignal,
): Promise<{ src: string; offset: number } | null> {
  const config = await takeSelection(signal);
  if (config === "invalid") return null;
  const match = config && configMatchesTrack(config, title, artist);
  const offset = match ? config.offset : 0;
  const chosen = match ? config.mvType : pinnedMvType(title, artist);
  if (chosen)
    return {
      src: backgroundVideoUrl(stripFeat(title), artist, chosen),
      offset,
    };
  // No MV type chosen: a 3DMV if one exists, then a 2DMV, then the plain video.
  // Project SEKAI backgrounds are stored under the title without "(feat. …)".
  // Both are checked at once, so a slow link pays one round trip, not two.
  const candidates = (["3dmv", "2dmv"] as const).map((type) =>
    backgroundVideoUrl(stripFeat(title), artist, type),
  );
  const found = await Promise.all(
    candidates.map((src) => backgroundExists(src, signal)),
  );
  const index = found.indexOf(true);
  if (index !== -1) return { src: candidates[index], offset };
  const songName = isPjskArtist(artist) ? stripFeat(title) : title;
  return { src: backgroundVideoUrl(songName, artist, ""), offset };
}

/** The MV type pinned for this song in `PJSK_MV_TYPES`, or "" when none is. */
export function pinnedMvType(
  title: string,
  artist: string,
  list: typeof PJSK_MV_TYPES = PJSK_MV_TYPES,
): MvType {
  const song = normalizeMeta(stripFeat(title));
  const artists = new Set(artist.split(/\s*,\s*/).map(normalizeMeta));
  const entry = list.find(
    (item) =>
      normalizeMeta(stripFeat(item.song)) === song &&
      (!item.artist || artists.has(normalizeMeta(item.artist))),
  );
  return entry?.mvType ?? "";
}

/** HEAD request: whether `/v3/background` has this file, without downloading it. */
async function backgroundExists(
  src: string,
  signal: AbortSignal,
): Promise<boolean> {
  try {
    const res = await fetch(src, {
      method: "HEAD",
      signal: withTimeout(signal, LOOKUP_TIMEOUT_MS),
      cache: "no-store",
    });
    return res.ok;
  } catch (error) {
    if (signal.aborted) throw error;
    return false;
  }
}
