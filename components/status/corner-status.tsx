"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import usePortfolioStatus from "../../hooks/use-portfolio-status";
import { flyHome, flyToCorner } from "../../lib/status/status-morph";
import { frameBays } from "../../lib/frame-outline";
import { findTab } from "../../lib/tabs";
import DiscordIdentity from "./discord-identity";
import SpotifyWidget from "./spotify-widget";
import styles from "./corner-status.module.css";

// The frame's accent line goes around each corner (layout/frame-line.tsx).
const leftBay = (edge: HTMLSpanElement) => frameBays.add("top-left", edge);
const rightBay = (edge: HTMLSpanElement) => frameBays.add("top-right", edge);

const FADE = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.3 },
};

function Corners({
  leaving,
  onLeft,
}: {
  /** Home is on screen: fly to its widgets' place, then go. */
  leaving: boolean;
  onLeft: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const reached = useRef<ReturnType<ReturnType<typeof flyHome>>>(undefined);
  const { discord, payload, spotify, spotifyLoading, spotifySyncedAt } =
    usePortfolioStatus();
  const hasDiscord = !!discord;
  const hasSong = !spotifyLoading && spotify.isPlaying;
  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    if (!leaving) {
      flyToCorner(element, reached.current);
      reached.current = undefined;
      return;
    }
    const cancel = flyHome(element, onLeft);
    return () => {
      reached.current = cancel();
    };
  }, [leaving, onLeft]);
  // The song's progress line (main-frame.module.css) runs between the corners.
  useEffect(() => {
    const element = root.current;
    if (!element || leaving) return;
    const html = document.documentElement.style;
    const measure = () => {
      for (const side of ["left", "right"]) {
        const corner = element.querySelector<HTMLElement>(
          `[data-side="${side}"]`,
        );
        html.setProperty(`--corner-${side}`, `${corner?.offsetWidth ?? 0}px`);
      }
    };
    const observer = new ResizeObserver(measure);
    for (const corner of element.children) observer.observe(corner);
    measure();
    return () => {
      observer.disconnect();
      html.removeProperty("--corner-left");
      html.removeProperty("--corner-right");
    };
  }, [leaving, hasDiscord, hasSong]);
  return (
    <div
      ref={root}
      className={styles.corners}
      inert={leaving || undefined}
      data-snow-ignore
    >
      <AnimatePresence initial={false}>
        {hasDiscord && (
          <motion.div
            key="discord"
            className={styles.corner}
            data-side="left"
            {...FADE}
          >
            <span
              ref={leftBay}
              className={styles.edge}
              data-morph-edge
              aria-hidden="true"
            />
            <DiscordIdentity discord={discord} />
          </motion.div>
        )}
        {hasSong && (
          <motion.div
            key="song"
            className={`${styles.corner} ${styles.song}`}
            data-side="right"
            aria-label="Live Spotify status"
            {...FADE}
          >
            <span
              ref={rightBay}
              className={styles.edge}
              data-morph-edge
              aria-hidden="true"
            />
            <SpotifyWidget
              compact
              corner
              spotify={spotify}
              error={payload.errors.spotify}
              syncedAt={spotifySyncedAt}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CornerSwitch() {
  const path = usePathname();
  const tab = findTab(useSearchParams()?.get("tab"));
  const home = path === "/" && tab === "home";
  const [shown, setShown] = useState(!home);
  if (!home && !shown) setShown(true);
  const hide = useCallback(() => setShown(false), []);
  return shown ? <Corners leaving={home} onLeft={hide} /> : null;
}

/** Phones, either way up, have no room to spare: only Home shows the two. */
const ROOMY = "(min-width: 768px) and (min-height: 500px)";
const subscribe = (update: () => void) => {
  const query = matchMedia(ROOMY);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
};

/**
 * The Discord profile and the song on every page but Home, which has its own.
 * They come from the visitor's saved profile and the live socket, so there is
 * nothing to render on the server.
 */
export default function CornerStatus() {
  const shown = useSyncExternalStore(
    subscribe,
    () => matchMedia(ROOMY).matches,
    () => false,
  );
  return shown ? (
    <Suspense fallback={null}>
      <CornerSwitch />
    </Suspense>
  ) : null;
}
