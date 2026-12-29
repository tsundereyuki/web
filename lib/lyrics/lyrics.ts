import { isRecord } from "../json";
import type { SpotifyView } from "../status/status-types";

/** One timed word or syllable; `joined` means no space follows it. */
export type LyricWord = {
  time: number;
  endTime: number;
  text: string;
  joined: boolean;
};

/** One timed line, in milliseconds from the start of the track. */
export type LyricLine = {
  time: number;
  text: string;
  endTime?: number;
  /** Word-by-word timing, when the provider has it. */
  words?: LyricWord[];
};

function readWords(value: unknown): LyricWord[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const words: LyricWord[] = [];
  for (const item of value) {
    if (!isRecord(item) || typeof item.text !== "string") return undefined;
    const time = finite(item.startTime);
    const endTime = finite(item.endTime);
    if (time === undefined || endTime === undefined) return undefined;
    words.push({
      time,
      endTime: Math.max(time, endTime),
      text: item.text,
      joined: item.isPartOfWord === true,
    });
  }
  return words.length > 0 ? words : undefined;
}

/** Lyrics as returned by `GET /v3/lyrics` on the site's own API. */
export type LyricsRecord = {
  provider: string;
  type: string;
  synced: boolean;
  instrumental: boolean;
  lines: LyricLine[];
  plain: string | null;
  attribution: { provider: string; url?: string } | null;
};

function finite(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : undefined;
}

/**
 * A line some Chinese providers return in place of lyrics, such as
 * "纯音乐，请欣赏" (instrumental, please enjoy) or "暂无歌词" (no lyrics yet).
 * It has to be the whole line, so a song that sings about 纯音乐 is kept.
 */
const NO_LYRICS_NOTICE = new RegExp(
  "^[\\p{P}\\p{S}\\s]*(?:" +
    "(?:[此本该該这這]首?(?:歌曲|歌|曲)?[为為是])?" +
    "(?:(?:没有|沒有|无|無)填[词詞]的)?(?:纯音乐|純音樂)" +
    "(?:[\\p{P}\\s]*[请請][您你]?(?:欣赏|欣賞))?" +
    "|(?:暂无|暫無|没有|沒有)(?:歌词|歌詞)" +
    ")[\\p{P}\\p{S}\\s]*$",
  "u",
);

/** Reads the `data` object of a successful `/v3/lyrics` response. */
export function normalizeLyrics(value: unknown): LyricsRecord | null {
  if (!isRecord(value) || value.success !== true || !isRecord(value.data))
    return null;
  const data = value.data;
  const synced = data.synced === true;
  const lines: LyricLine[] = [];
  if (synced && Array.isArray(data.lines)) {
    for (const line of data.lines) {
      if (!isRecord(line) || typeof line.text !== "string") continue;
      const time = finite(line.startTime);
      if (time === undefined) continue;
      const endTime = finite(line.endTime);
      const words = readWords(line.syllables);
      lines.push({
        time,
        text: line.text,
        ...(endTime !== undefined && endTime > time ? { endTime } : {}),
        ...(words ? { words } : {}),
      });
    }
    lines.sort((a, b) => a.time - b.time);
  }
  const plain = typeof data.plain === "string" ? data.plain : null;
  const texts = [
    ...lines.map((line) => line.text),
    ...(plain?.split(/\r?\n/) ?? []),
  ];
  const attribution = isRecord(data.attribution) ? data.attribution : null;
  return {
    provider: typeof data.provider === "string" ? data.provider : "unknown",
    type: typeof data.type === "string" ? data.type : "line",
    synced,
    // Such a notice can come with credits ("作曲 : …"), so any line counts.
    instrumental:
      data.instrumental === true ||
      texts.some((text) => NO_LYRICS_NOTICE.test(text)),
    lines,
    plain,
    attribution:
      attribution && typeof attribution.provider === "string"
        ? {
            provider: attribution.provider,
            ...(typeof attribution.url === "string" &&
            /^https:\/\//.test(attribution.url)
              ? { url: attribution.url }
              : {}),
          }
        : null,
  };
}

export function activeLyricIndex(
  lines: LyricLine[],
  progress: number,
  endGraceMs = 0,
): number {
  let index = -1;
  for (let i = 0; i < lines.length && lines[i].time <= progress; i++) index = i;
  return index >= 0 &&
    lines[index].endTime !== undefined &&
    progress >= lines[index].endTime! + endGraceMs
    ? -1
    : index;
}

/** How far through a word the track is, from 0 to 1. */
export function wordFill(word: LyricWord, progress: number): number {
  if (progress <= word.time) return 0;
  if (progress >= word.endTime) return 1;
  return (progress - word.time) / (word.endTime - word.time);
}

export function spotifyTrackId(url: string): string | null {
  const match = url.match(
    /^https:\/\/open\.spotify\.com\/(?:intl-[a-z]+\/)?track\/([A-Za-z0-9]{22})(?:[?#].*)?$/,
  );
  return match?.[1] ?? null;
}

/** The `/v3/lyrics` query for a track; empty when nothing is playing. */
export function lyricsQuery(track: SpotifyView | undefined): string {
  if (!track?.isPlaying) return "";
  const query = new URLSearchParams({
    songName: track.title,
    artist: track.artist,
  });
  if (track.album) query.set("album", track.album);
  const duration = Math.round(track.duration / 1000);
  if (duration >= 1 && duration <= 3600)
    query.set("duration", String(duration));
  const id = spotifyTrackId(track.url);
  if (id) query.set("spotifyId", id);
  return query.toString();
}

export function preparePreviewLyrics(lines: LyricLine[]): LyricLine[] {
  const visible: LyricLine[] = [];
  for (const [index, line] of lines.entries()) {
    const text = line.text.replace(/[♩♪♫♬🎵🎶][︎️]?/gu, "").trim();
    if (!text) continue;
    const endTime = Math.min(
      line.endTime ?? Infinity,
      lines[index + 1]?.time ?? Infinity,
    );
    const words = line.words?.filter((word) => word.text.trim());
    visible.push({
      ...line,
      text,
      words: words?.length ? words : undefined,
      ...(Number.isFinite(endTime) ? { endTime } : {}),
    });
  }
  return visible;
}
