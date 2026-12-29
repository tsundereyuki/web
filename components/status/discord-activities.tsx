"use client";

import Image from "next/image";
import { useSyncExternalStore, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  GamepadIcon,
  HeadphonesIcon,
  PlayCircleIcon,
  TrophyIcon,
  TvIcon,
} from "@curet/icons";
import { useSiteSettings } from "../settings/site-settings-provider";
import type { DiscordActivityView } from "../../lib/status/status-types";
import styles from "../../views/home/home.module.css";

const ICON = { size: 16, strokeWidth: 1.8, "aria-hidden": true } as const;
const TYPES: Record<string, { en: string; th: string; icon: ReactNode }> = {
  Playing: { en: "playing", th: "กำลังเล่น", icon: <GamepadIcon {...ICON} /> },
  Watching: { en: "watching", th: "กำลังดู", icon: <TvIcon {...ICON} /> },
  Listening: {
    en: "listening to",
    th: "กำลังฟัง",
    icon: <HeadphonesIcon {...ICON} />,
  },
  Competing: {
    en: "competing in",
    th: "กำลังแข่ง",
    icon: <TrophyIcon {...ICON} />,
  },
  Streaming: {
    en: "streaming",
    th: "กำลังสตรีม",
    icon: <PlayCircleIcon {...ICON} />,
  },
};

// One clock for the elapsed times, updated every 30s; the server has none.
const listeners = new Set<() => void>();
let clockNow = 0;
let clockTimer: number | undefined;
function subscribeClock(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    clockNow = Date.now();
    clockTimer = window.setInterval(() => {
      clockNow = Date.now();
      listeners.forEach((notify) => notify());
    }, 30_000);
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.clearInterval(clockTimer);
  };
}
const getClock = () => clockNow || (clockNow = Date.now());
const getServerClock = () => 0;

/** "3m", "1h 05m", in either language; "" under a minute or without a start. */
function elapsed(start: number, now: number, th: boolean) {
  if (!start || !now || now - start < 60_000) return "";
  const minutes = Math.floor((now - start) / 60_000);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (th) return hours ? `${hours} ชม. ${rest} นาที` : `${minutes} นาที`;
  return hours ? `${hours}h ${String(rest).padStart(2, "0")}m` : `${minutes}m`;
}

function ActivityIcon({ activity }: { activity: DiscordActivityView }) {
  return (
    <span className={styles.activityIcon}>
      {activity.icon ? (
        <Image
          src={activity.icon}
          alt=""
          width={32}
          height={32}
          // Already small images on Discord's own CDN.
          unoptimized
        />
      ) : (
        (TYPES[activity.type]?.icon ?? <GamepadIcon {...ICON} />)
      )}
    </span>
  );
}

/**
 * What Yuki is doing on Discord right now (playing, watching…), under the
 * profile. Comes from the live presence only, so it shows nothing until the
 * socket answers and updates as the activities change.
 */
export default function DiscordActivities({
  activities,
}: {
  activities: DiscordActivityView[];
}) {
  const { language, t } = useSiteSettings();
  const reducedMotion = useReducedMotion();
  const now = useSyncExternalStore(subscribeClock, getClock, getServerClock);
  const th = language === "th";
  return (
    <ul
      className={styles.activities}
      aria-label={t("Discord activities", "กิจกรรมบน Discord")}
    >
      <AnimatePresence initial={false}>
        {activities.map((activity) => {
          const type = TYPES[activity.type];
          const time = elapsed(activity.start, now, th);
          const lines = [activity.details, activity.state].filter(Boolean);
          return (
            <motion.li
              key={activity.key}
              className={styles.activity}
              layout={reducedMotion ? false : "position"}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: reducedMotion ? 0 : 0.3,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <ActivityIcon activity={activity} />
              <span className={styles.activityText}>
                <span className={styles.activityName}>
                  {type && (
                    <span className={styles.activityType}>
                      {th ? type.th : type.en}{" "}
                    </span>
                  )}
                  <strong>{activity.name}</strong>
                </span>
                {lines.length > 0 && (
                  <span className={styles.activityDetail}>
                    {lines.join(" · ")}
                  </span>
                )}
                {time && (
                  <span className={styles.activityTime}>
                    {t(`for ${time}`, `มา ${time}`)}
                  </span>
                )}
              </span>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}
