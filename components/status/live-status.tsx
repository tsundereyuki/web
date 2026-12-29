"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { StatusIcon } from "./status-icon";
import SpotifyWidget from "./spotify-widget";
import DiscordActivities from "./discord-activities";
import usePortfolioStatus from "../../hooks/use-portfolio-status";
import { useSiteSettings } from "../settings/site-settings-provider";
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
  const { t } = useSiteSettings();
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
      className={`${styles.status} ${className}`}
      style={{ viewTransitionName: "home-status" }}
    >
      {/* The profile, with what Yuki is doing on Discord under it. */}
      <div className={styles.discord}>
        <div
          // Names keep their own capitalization (the site is lowercase otherwise).
          className={`${styles.profile} normal-case`}
          // Its own layer in the language-switch transition, kept still: nothing
          // in it is translated, so it shouldn't fade out and back in.
          style={{ viewTransitionName: "discord-profile" }}
          role="group"
          aria-label={t("Discord profile", "โปรไฟล์ Discord")}
        >
          <span className={styles.avatar}>
            {discord?.avatar ? (
              <Image src={discord.avatar} alt="" fill sizes="32px" priority />
            ) : (
              <StatusIcon name="discord" size={18} />
            )}
            <span
              className={styles.presence}
              data-status={discord?.status ?? "offline"}
              role="img"
              aria-label={`Discord: ${discord?.status ?? "offline"}`}
            />
          </span>
          <span className={styles.profileText}>
            <span className={styles.nameRow}>
              <strong>
                {discord?.displayName ||
                  discord?.globalName ||
                  discord?.username ||
                  "Rynnie"}
              </strong>
              {discord?.serverTag && (
                <span
                  className={styles.serverTag}
                  title={t("Server Tag", "แท็กเซิร์ฟเวอร์")}
                >
                  {discord.serverTag.badge && (
                    <Image
                      src={discord.serverTag.badge}
                      alt=""
                      width={14}
                      height={14}
                      // Already a 32px image from Discord's CDN.
                      unoptimized
                    />
                  )}
                  <span>{discord.serverTag.tag}</span>
                </span>
              )}
            </span>
            <span>@{discord?.username || "melrynni"}</span>
          </span>
        </div>
        <DiscordActivities activities={activities} />
      </div>
      <AnimatePresence>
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
