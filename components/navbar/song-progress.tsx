"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import {
  lyricsProgress,
  reconcileLyricsPlayback,
  type LyricsPlayback,
} from "@/lib/lyrics/lyrics-playback";
import { spotifyStream } from "@/lib/status/status-stream";
import styles from "./portfolio-navbar.module.css";

/** The notch's outline, left to right, from where the frame curves into it. */
function outline(width: number, height: number, radius: number) {
  const arc = (sweep: 0 | 1, x: number, y: number) =>
    `A${radius} ${radius} 0 0 ${sweep} ${x} ${y}`;
  return [
    `M${-radius} ${height}`,
    arc(0, 0, height - radius),
    `V${radius}`,
    arc(1, radius, 0),
    `H${width - radius}`,
    arc(1, width, radius),
    `V${height - radius}`,
    arc(0, width + radius, height),
  ].join("");
}

/**
 * How far the playing song is: a line in its colour around the navbar's notch,
 * filling from left to right. One animation runs for the rest of the song, so
 * nothing renders in between; each update from Spotify only corrects it.
 */
export default function SongProgress() {
  const root = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    const svg = root.current!;
    const notch = svg.parentElement!;
    // Its callback runs before the paint, so the line keeps up with the notch.
    const observer = new ResizeObserver(([entry]) => {
      const { inlineSize, blockSize } = entry.borderBoxSize[0];
      const radius = parseFloat(getComputedStyle(notch).borderTopLeftRadius);
      const d = outline(inlineSize, blockSize, radius);
      for (const path of svg.children) path.setAttribute("d", d);
    });
    observer.observe(notch, { box: "border-box" });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const svg = root.current!;
    let playback: LyricsPlayback | null = null;
    let running: Animation | undefined;
    const update = () => {
      const { data, updatedAt } = spotifyStream.getSnapshot();
      const now = Date.now();
      playback = reconcileLyricsPlayback(playback, data, updatedAt, now);
      const { isPlaying, duration } = playback.track;
      const visible = isPlaying && duration > 0;
      svg.toggleAttribute("data-playing", visible);
      // Stays where it was while it fades out.
      if (!visible) return running?.pause();
      const position = lyricsProgress(playback, now);
      const left = duration - position;
      running?.cancel();
      running = svg.lastElementChild!.animate(
        { strokeDashoffset: [1 - position / duration, 0] },
        {
          duration: left,
          fill: "forwards",
          // Under half a pixel each, rather than a repaint every frame.
          easing: `steps(${Math.max(1, Math.ceil(left / 250))})`,
        },
      );
    };
    update();
    const unsubscribe = spotifyStream.subscribe(update);
    return () => {
      unsubscribe();
      running?.cancel();
    };
  }, []);

  return (
    <svg ref={root} className={styles.songProgress} aria-hidden="true">
      <path />
      <path pathLength={1} />
    </svg>
  );
}
