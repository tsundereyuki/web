"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSiteSettings } from "../settings/site-settings-provider";
import { StatusIcon } from "./status-icon";
import type { SpotifyView } from "@/lib/status/status-types";
import { spotifyPageUrl } from "@/lib/lyrics/spotify";
import { stripFeat } from "@/lib/theme/background-video";
import {
  activeLyricIndex,
  lyricsQuery,
  preparePreviewLyrics,
  wordFill,
  type LyricWord,
} from "@/lib/lyrics/lyrics";
import {
  followPlayback,
  lyricsProgress,
  type LyricsPlayback,
} from "@/lib/lyrics/lyrics-playback";
import useTrackLyrics from "@/hooks/use-track-lyrics";
import styles from "./spotify-widget.module.css";

/**
 * One line of the lyrics preview. Every line uses the same size; one too long
 * for the widget ends in an ellipsis, with the full line in its tooltip.
 */
function LyricLine({
  text,
  words,
  progress,
  measuredAt,
  current = false,
  center = false,
  gridRow,
}: {
  text: string;
  words?: LyricWord[];
  progress: number;
  /** When `progress` was measured (Date.now()), to run on between ticks. */
  measuredAt: number;
  current?: boolean;
  center?: boolean;
  gridRow: number;
}) {
  const wordsRef = useRef<HTMLSpanElement>(null);
  const live = current && !!words;
  // The widget's clock ticks every 100ms; paint the fill every frame so it
  // glides instead of stepping. Before the first paint, so a line that appears
  // half sung doesn't start out dim.
  useLayoutEffect(() => {
    if (!live || !words) return;
    let frame = 0;
    const paint = () => {
      const now = progress + Math.max(0, Date.now() - measuredAt);
      // Once every word is sung, the whole line glows together.
      wordsRef.current?.toggleAttribute(
        "data-done",
        now >= words[words.length - 1].endTime,
      );
      const spans = wordsRef.current?.children;
      if (spans)
        words.forEach((word, i) => {
          const el = spans[i] as HTMLElement | undefined;
          if (!el) return;
          el.style.setProperty("--fill", wordFill(word, now).toFixed(4));
          el.toggleAttribute(
            "data-active",
            now >= word.time && now < word.endTime + 150,
          );
        });
      frame = requestAnimationFrame(paint);
    };
    paint();
    return () => cancelAnimationFrame(frame);
  }, [live, words, progress, measuredAt]);
  return (
    <p
      aria-current={current || undefined}
      data-words={(current && words) || undefined}
      data-center={center || undefined}
      data-morph-line={center || undefined}
      style={{ gridRow }}
      title={text}
    >
      {current && words ? (
        <span aria-label={text} ref={wordsRef}>
          {words.map((word, i) => (
            <span key={`${word.time}-${i}`} aria-hidden data-word>
              {word.text}
              {!word.joined && i < words.length - 1 ? " " : ""}
            </span>
          ))}
        </span>
      ) : (
        text
      )}
    </p>
  );
}

/**
 * Apple Music style "• • •" for a long instrumental gap: the dots light up
 * one after another across the gap, breathing while they wait.
 */
function LyricGap({
  start,
  end,
  progress,
  measuredAt,
  gridRow,
}: {
  start: number;
  end: number;
  progress: number;
  measuredAt: number;
  gridRow: number;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    let frame = 0;
    const paint = () => {
      const now = progress + Math.max(0, Date.now() - measuredAt);
      const el = ref.current;
      if (el) {
        // The last stretch is the exit: the dots swell up, then bounce
        // down to nothing just as the next line starts (like Apple Music).
        const exit = Math.min(900, (end - start) * 0.2);
        const outStart = end - exit;
        const lit = Math.min(
          1,
          Math.max(0, (now - start) / (outStart - start)),
        );
        Array.from(el.children).forEach((dot, i) =>
          (dot as HTMLElement).style.setProperty(
            "--lit",
            Math.min(1, Math.max(0, lit * 3 - i)).toFixed(3),
          ),
        );
        const p = Math.min(1, Math.max(0, (now - outStart) / exit));
        let scale = 1;
        let alpha = 1;
        if (p > 0 && p < 0.45) {
          const k = p / 0.45;
          scale = 1 + 0.22 * (1 - (1 - k) ** 3);
        } else if (p >= 0.45) {
          const k = (p - 0.45) / 0.55;
          // Ease-in-back: a tiny lift before it drops away.
          const c = 1.7;
          scale = 1.22 * (1 - ((c + 1) * k ** 3 - c * k ** 2));
          alpha = 1 - k ** 2;
        }
        el.style.setProperty("--scale", Math.max(0, scale).toFixed(3));
        el.style.setProperty("--alpha", alpha.toFixed(3));
      }
      frame = requestAnimationFrame(paint);
    };
    paint();
    return () => cancelAnimationFrame(frame);
  }, [start, end, progress, measuredAt]);
  return (
    <p
      ref={ref}
      className={styles.gap}
      role="img"
      aria-label="Instrumental"
      data-center
      data-morph-line
      style={{ gridRow }}
    >
      <span />
      <span />
      <span />
    </p>
  );
}

function SpotifyArtwork({ src }: { src: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src) return <StatusIcon name="spotify" size={28} />;
  return (
    // Artwork URLs come from the live Spotify status provider.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      referrerPolicy="no-referrer"
      decoding="async"
      onError={() => setFailedSrc(src)}
    />
  );
}

export default function SpotifyWidget({
  spotify,
  error,
  compact = false,
  corner = false,
  syncedAt = 0,
}: {
  spotify: SpotifyView;
  error?: string | null;
  compact?: boolean;
  /** In a page's top right corner, with smaller lyrics (corner-status.tsx). */
  corner?: boolean;
  syncedAt?: number;
}) {
  const { t } = useSiteSettings();
  const [playback, setPlayback] = useState<LyricsPlayback | null>(() =>
    spotify.isPlaying
      ? followPlayback(null, spotify, syncedAt, Date.now())
      : null,
  );
  const [clock, setClock] = useState(playback?.receivedAt ?? 0);
  useEffect(() => {
    if (!spotify.isPlaying) return;
    const tick = () => {
      if (document.hidden) return;
      const now = Date.now();
      setClock(now);
      setPlayback((previous) =>
        followPlayback(previous, spotify, syncedAt, now),
      );
    };
    const frame = window.requestAnimationFrame(tick);
    const timer = window.setInterval(tick, 100);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, [spotify, syncedAt]);
  const sameTrack =
    playback?.track.title === spotify.title &&
    playback.track.artist === spotify.artist &&
    playback.track.url === spotify.url;
  const progress =
    sameTrack && playback ? lyricsProgress(playback, clock) : spotify.progress;
  const {
    lyrics,
    loading,
    error: lyricsError,
  } = useTrackLyrics(lyricsQuery(spotify));
  const lines = useMemo(
    () => preparePreviewLyrics(lyrics?.lines ?? []),
    [lyrics],
  );
  const index = activeLyricIndex(lines, progress, 2_000);
  const previewIndex = Math.max(
    0,
    lines.findLastIndex((line) => line.time <= progress),
  );
  const windowStart =
    lines.length <= 3
      ? 0
      : Math.min(Math.max(0, previewIndex - 1), lines.length - 3);
  const visibleLines = lines.slice(windowStart, windowStart + 3);
  // Lines that come quickly move quickly; slow lines glide in slowly.
  const currentLine = lines[previewIndex];
  const lineSpeed = Math.round(
    Math.min(
      650,
      Math.max(
        140,
        ((lines[previewIndex + 1]?.time ?? Infinity) -
          (currentLine?.time ?? 0)) *
          0.15,
      ),
    ),
  );
  // A long instrumental stretch (intro, or a break between lines) gets the
  // "• • •" in the middle, between the line before and the line after.
  const nextIndex = lines.findIndex((line) => line.time > progress);
  const before = lines[nextIndex - 1];
  const gapStart =
    nextIndex < 0 ? -1 : before ? (before.endTime ?? Infinity) : 0;
  const gap =
    nextIndex >= 0 &&
    progress >= gapStart &&
    lines[nextIndex].time - gapStart >= 5_000
      ? { start: gapStart, end: lines[nextIndex].time, nextIndex }
      : null;
  const artist = spotify.primaryArtist || spotify.artist.split(/,\s+/)[0];
  // Feature credits ("(feat. …)") only crowd the card; the artist line
  // already names who made it.
  const title = spotify.isPlaying
    ? stripFeat(spotify.title)
    : t("Nothing is playing", "ยังไม่มีเพลงที่กำลังเล่น");
  const showLyrics =
    spotify.isPlaying &&
    !loading &&
    !lyricsError &&
    !lyrics?.instrumental &&
    lines.length > 0;

  // What the widget appears with was on screen already, in the copy it takes
  // over from, so only what comes after eases in.
  const song = spotify.isPlaying ? `${title}\u0000${artist}` : "idle";
  const previewKey = gap ? `gap-${gap.nextIndex}` : `${windowStart}`;
  const [first] = useState({ song, preview: showLyrics && previewKey });
  const settled = first.song === song;
  const settledPreview = settled && first.preview === previewKey;

  const preview = (
    <>
      {showLyrics && gap && (
        <div
          className={styles.preview}
          key={previewKey}
          data-settled={settledPreview || undefined}
          data-morph={corner ? undefined : "lyrics"}
        >
          {before && (
            <LyricLine
              text={before.text}
              progress={progress}
              measuredAt={clock}
              gridRow={1}
            />
          )}
          <LyricGap
            start={gap.start}
            end={gap.end}
            progress={progress}
            measuredAt={clock}
            gridRow={2}
          />
          <LyricLine
            text={lines[gap.nextIndex].text}
            progress={progress}
            measuredAt={clock}
            gridRow={3}
          />
        </div>
      )}
      {showLyrics && !gap && (
        <div
          className={styles.preview}
          key={previewKey}
          data-settled={settledPreview || undefined}
          data-morph={corner ? undefined : "lyrics"}
          style={{ "--lyric-speed": `${lineSpeed}ms` } as React.CSSProperties}
        >
          {visibleLines.map((line, slot) => (
            <LyricLine
              key={`${windowStart}-${line.time}-${slot}`}
              text={line.text}
              words={line.words}
              progress={progress}
              measuredAt={clock}
              current={windowStart + slot === index}
              center={slot === 1}
              gridRow={slot + 1}
            />
          ))}
        </div>
      )}
    </>
  );

  return (
    <section
      className={`${styles.card} ${compact ? styles.compact : ""} normal-case`}
      data-corner={corner || undefined}
      aria-labelledby="spotify-widget-title"
    >
      <div className={styles.track}>
        <div className={styles.copy} data-morph="song-copy" data-morph-fit>
          <h2
            // Re-mounted per song, so a new title fades in (see .copy h2).
            key={song}
            data-settled={settled || undefined}
            id="spotify-widget-title"
            className={title.length > 45 ? styles.longTitle : undefined}
            title={spotify.isPlaying ? `${title} — ${artist}` : title}
          >
            {spotify.isPlaying ? (
              <>
                <a
                  className={styles.songTitle}
                  data-morph-fit-to
                  href={spotifyPageUrl(spotify.url, `${title} ${artist}`)}
                  target="_blank"
                  rel="noreferrer"
                  title={title}
                  aria-label={t(
                    `Open ${title} on Spotify (opens in a new tab)`,
                    `เปิด ${title} บน Spotify (แท็บใหม่)`,
                  )}
                >
                  {title}
                </a>{" "}
                <span className={styles.artist} data-morph-fit-to>
                  {t("by", "โดย")}{" "}
                  <a
                    href={spotifyPageUrl(spotify.primaryArtistUrl, artist)}
                    target="_blank"
                    rel="noreferrer"
                    title={artist}
                    aria-label={t(
                      `Open ${artist} on Spotify (opens in a new tab)`,
                      `เปิด ${artist} บน Spotify (แท็บใหม่)`,
                    )}
                  >
                    {artist}
                  </a>
                </span>
              </>
            ) : (
              title
            )}
          </h2>
        </div>
        <div className={styles.artwork} data-morph="song-cover">
          <SpotifyArtwork src={spotify.artwork} />
        </div>
      </div>
      {corner ? (
        // Opens and closes with the lyrics, and the border around it.
        <div
          className={styles.room}
          data-open={showLyrics || undefined}
          data-morph="lyrics"
        >
          <div>{preview}</div>
        </div>
      ) : (
        preview
      )}
      {error && (
        <p className={styles.error} role="status">
          {error}
        </p>
      )}
    </section>
  );
}
