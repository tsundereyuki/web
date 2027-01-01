import type { LyricsRecord } from "./lyrics";

export class LyricsRequestError extends Error {
  constructor(public retryAt = 0) {
    super("Lyrics unavailable");
  }
}

export function createLyricsRequester() {
  const cache = new Map<
    string,
    { lyrics: LyricsRecord | null; expiresAt: number }
  >();
  const pending = new Map<string, Promise<LyricsRecord | null>>();
  let retryAt = 0;
  // Busy answers in a row. Each one doubles the wait, so a song the API keeps
  // missing (Retry-After: 3) is not asked for every few seconds on a slow link.
  let busy = 0;
  let busyQuery = "";
  /** A song's lyrics if they're here already; undefined if they aren't. */
  function saved(query: string): LyricsRecord | null | undefined {
    const entry = cache.get(query);
    return entry && entry.expiresAt > Date.now() ? entry.lyrics : undefined;
  }
  function requestLyrics(query: string): Promise<LyricsRecord | null> {
    const lyrics = saved(query);
    if (lyrics !== undefined) return Promise.resolve(lyrics);
    if (Date.now() < retryAt)
      return Promise.reject(new LyricsRequestError(retryAt));
    const existing = pending.get(query);
    if (existing) return existing;
    const request = fetch(`/api/lyrics?${query}`, {
      signal: AbortSignal.timeout(25_000),
    })
      .then(async (response) => {
        if (response.status === 429 || response.status === 503) {
          const after =
            Math.max(1, Number(response.headers.get("Retry-After")) || 60) *
            1000;
          if (busyQuery !== query) busy = 0;
          busyQuery = query;
          const delay = Math.max(
            after,
            Math.min(after * 2 ** Math.min(busy, 5), 60_000),
          );
          busy++;
          retryAt = Date.now() + delay + Math.random() * delay * 0.3;
        }
        if (!response.ok) throw new LyricsRequestError(retryAt);
        busy = 0;
        const data = (await response.json()) as { lyrics: LyricsRecord | null };
        if (cache.size >= 24) cache.delete(cache.keys().next().value!);
        cache.set(query, {
          lyrics: data.lyrics,
          expiresAt: Date.now() + (data.lyrics ? 86_400_000 : 300_000),
        });
        return data.lyrics;
      })
      .finally(() => pending.delete(query));
    pending.set(query, request);
    return request;
  }
  return Object.assign(requestLyrics, { saved });
}

export const requestLyrics = createLyricsRequester();
