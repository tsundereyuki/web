"use client";

import { useEffect, useRef } from "react";
import {
  lyricsProgress,
  reconcileLyricsPlayback,
  type LyricsPlayback,
} from "@/lib/lyrics/lyrics-playback";
import { spotifyStream } from "@/lib/status/status-stream";
import styles from "./main-frame.module.css";

/**
 * How far the playing song is: a faint line in its colour along the frame's
 * top edge. One animation runs for the rest of the song, so nothing renders
 * or ticks in between; each update from Spotify only corrects it.
 */
export default function SongProgress() {
  const line = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = line.current;
    if (!element) return;
    let playback: LyricsPlayback | null = null;
    let running: Animation | undefined;
    const update = () => {
      const { data, updatedAt } = spotifyStream.getSnapshot();
      const now = Date.now();
      playback = reconcileLyricsPlayback(playback, data, updatedAt, now);
      const { isPlaying, duration } = playback.track;
      const visible = isPlaying && duration > 0;
      element.toggleAttribute("data-playing", visible);
      // Stays where it was while it fades out.
      if (!visible) return running?.pause();
      const position = lyricsProgress(playback, now);
      running?.cancel();
      running = element.animate(
        [
          { transform: `scaleX(${position / duration})` },
          { transform: "scaleX(1)" },
        ],
        { duration: duration - position, fill: "forwards" },
      );
    };
    update();
    const unsubscribe = spotifyStream.subscribe(update);
    return () => {
      unsubscribe();
      running?.cancel();
    };
  }, []);
  return <span ref={line} className={styles.songProgress} />;
}
