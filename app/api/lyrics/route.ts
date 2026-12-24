import { isRecord } from "@/app/lib/json";
import { normalizeLyrics } from "@/app/lib/lyrics";
import { API_ORIGIN } from "@/app/lib/api-origin";
import { setTimeout as delay } from "node:timers/promises";

const LYRICS_URL = `${API_ORIGIN}/v3/lyrics`;

type Track = { songName: string; artist: string; spotifyId: string | null };

function fold(value: unknown) {
  return typeof value === "string"
    ? value.normalize("NFKC").trim().toLowerCase()
    : "";
}

// Autoget answers for whatever is playing at that moment, which can be the
// next song while the card still shows the previous one.
function describesTrack(body: unknown, track: Track) {
  if (!isRecord(body) || !isRecord(body.query)) return false;
  const query = body.query;
  if (track.spotifyId && typeof query.spotifyId === "string")
    return query.spotifyId === track.spotifyId;
  return (
    fold(query.songName) === fold(track.songName) &&
    fold(query.artist) === fold(track.artist)
  );
}

/**
 * Same-origin proxy for `GET /v3/lyrics` (the API sends no CORS headers).
 * The API gets lyrics for the owner's Spotify playback itself (autoget); the
 * query built by `lyricsQuery` only says which song the card shows, so an
 * answer for a different song is never passed on.
 */
export async function GET(request: Request) {
  const input = new URL(request.url).searchParams;
  const songName = input.get("songName")?.trim();
  const artist = input.get("artist")?.trim();
  const album = input.get("album")?.trim();
  const duration = input.get("duration");
  const spotifyId = input.get("spotifyId");
  if (
    !songName ||
    !artist ||
    songName.length > 500 ||
    artist.length > 500 ||
    (album && album.length > 500) ||
    (spotifyId !== null && !/^[A-Za-z0-9]{22}$/.test(spotifyId)) ||
    (duration !== null &&
      (!/^\d+$/.test(duration) ||
        Number(duration) < 1 ||
        Number(duration) > 3600))
  ) {
    return Response.json(
      { error: "Provide a valid track title, artist, and duration." },
      { status: 400 },
    );
  }
  const track = { songName, artist, spotifyId };

  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt) await delay(1000);
      const response = await fetch(LYRICS_URL, {
        headers: { Accept: "application/json" },
        cache: "no-store",
        // Three tries plus their pauses stay under the browser's 25 s limit
        // (lyrics-request.ts), so a slow upstream answers instead of timing out.
        signal: AbortSignal.timeout(7_000),
      });
      if (response.status === 429 || response.status === 503) {
        const raw = response.headers.get("Retry-After");
        const seconds = raw && /^\d+$/.test(raw) ? Number(raw) : 60;
        return Response.json(
          { error: "Lyrics are temporarily unavailable." },
          {
            status: response.status,
            headers: {
              "Retry-After": String(Math.max(1, seconds)),
              "Cache-Control": "no-store",
            },
          },
        );
      }
      if (!response.ok && response.status !== 404)
        throw new Error("Lyrics unavailable");
      const body: unknown = await response.json();
      if (!describesTrack(body, track)) continue;
      if (response.status === 404)
        return Response.json(
          { lyrics: null },
          { headers: { "Cache-Control": "no-store" } },
        );
      const lyrics = normalizeLyrics(body);
      if (!lyrics) throw new Error("Invalid lyrics");
      return Response.json(
        { lyrics },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    // Spotify has moved on (or not caught up yet); ask again shortly.
    return Response.json(
      { error: "Lyrics are for a different song." },
      {
        status: 503,
        headers: { "Retry-After": "3", "Cache-Control": "no-store" },
      },
    );
  } catch {
    return Response.json(
      { error: "Could not load lyrics. Please try again." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
