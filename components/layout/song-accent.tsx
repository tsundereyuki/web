"use client";

import { useEffect, useSyncExternalStore } from "react";
import { spotifyStream } from "@/lib/status/status-stream";
import { normalizeSpotify } from "@/lib/lyrics/spotify";
import { songColorsFromImage } from "@/lib/lyrics/song-accent";
import { THEME_COLOR } from "@/lib/theme/theme";
import styles from "./main-frame.module.css";

/**
 * The browser UI colour: <meta name="theme-color">, used by Chrome on Android
 * and installed web apps. iOS 26 Safari ignores it and reads the page's
 * background instead (see .frame in main-frame.module.css).
 */
function setThemeColor(color: string) {
  for (const meta of document.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"]',
  ))
    meta.content = color;
}

// The playing song's cover URL ("" when nothing plays), cached per snapshot.
let lastData: unknown;
let lastCover = "";
function coverUrl(): string {
  const { data } = spotifyStream.getSnapshot();
  if (data !== lastData) {
    lastData = data;
    const view = normalizeSpotify(data);
    lastCover = view?.isPlaying && view.artwork ? view.artwork : "";
  }
  return lastCover;
}
const empty = () => "";

/**
 * Tints the site from the playing song's cover: --song-accent (now-playing
 * title and artist) and --song-background (the area outside the frame).
 * With nothing playing, or a grey cover, both go back to their defaults
 * (see globals.css, which also animates the change).
 */
export default function SongAccent() {
  const cover = useSyncExternalStore(spotifyStream.subscribe, coverUrl, empty);
  useEffect(() => {
    const root = document.documentElement.style;
    const reset = () => {
      root.removeProperty("--song-accent");
      root.removeProperty("--song-background");
      root.removeProperty("--song-bar");
      setThemeColor(THEME_COLOR);
    };
    if (!cover) return reset();
    const controller = new AbortController();
    void songColorsFromImage(cover, controller.signal).then((colors) => {
      if (controller.signal.aborted) return;
      if (!colors) return reset();
      root.setProperty("--song-accent", colors.accent);
      root.setProperty("--song-background", colors.background);
      // Unregistered, so it switches at once for Safari's bar sampling.
      root.setProperty("--song-bar", colors.background);
      setThemeColor(colors.background);
    });
    return () => controller.abort();
  }, [cover]);
  useEffect(
    () => () => {
      document.documentElement.style.removeProperty("--song-accent");
      document.documentElement.style.removeProperty("--song-background");
      document.documentElement.style.removeProperty("--song-bar");
      setThemeColor(THEME_COLOR);
    },
    [],
  );
  // iOS 26 Safari colours its status bar and toolbar from a fixed element
  // touching the screen edge. These strips carry the song colour there and are
  // masked so they never draw over the page.
  return (
    <>
      <span className={styles.safariTint} data-edge="top" />
      <span className={styles.safariTint} data-edge="bottom" />
    </>
  );
}
