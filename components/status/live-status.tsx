"use client";

import { useLayoutEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import DiscordIdentity from "./discord-identity";
import SpotifyWidget from "./spotify-widget";
import DiscordActivities from "./discord-activities";
import usePortfolioStatus from "../../hooks/use-portfolio-status";
import { leaveHome } from "../../lib/status/status-morph";
import type { DiscordProfile } from "../../lib/status/status-types";
import styles from "../../views/home/home.module.css";

export default function LiveStatus({
  initialDiscord = null,
  discordUpdatedAt = 0,
  className = "",
}: {
  initialDiscord?: DiscordProfile | null;
  discordUpdatedAt?: number;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  // Off to another page: its corner copy sets out from where these are.
  useLayoutEffect(() => {
    const element = root.current;
    return () => {
      if (element) leaveHome(element);
    };
  }, []);
  const reducedMotion = useReducedMotion();
  const {
    discord,
    activities = [],
    payload,
    spotify,
    spotifyLoading,
    spotifySyncedAt,
  } = usePortfolioStatus({
    profile: initialDiscord,
    updatedAt: discordUpdatedAt,
  });
  return (
    <div
      ref={root}
      data-home-status
      className={`${styles.status} ${className}`}
      style={{ viewTransitionName: "home-status" }}
    >
      {/* The profile, with what Yuki is doing on Discord under it. */}
      <div className={styles.discord}>
        <DiscordIdentity discord={discord} />
        <DiscordActivities activities={activities} />
      </div>
      <AnimatePresence initial={false}>
        {!spotifyLoading && spotify.isPlaying && (
          <motion.div
            key="now-playing"
            className={`${styles.nowPlaying} normal-case`}
            aria-label="Live Spotify status"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: reducedMotion ? 0 : 0.4,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <SpotifyWidget
              compact
              spotify={spotify}
              error={payload.errors?.spotify}
              syncedAt={spotifySyncedAt}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
