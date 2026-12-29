"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import {
  getDiscordProfileSnapshot,
  rememberDiscordProfile,
  subscribeDiscordProfile,
} from "@/lib/status/discord-profile-cache";
import { discordStream, spotifyStream } from "@/lib/status/status-stream";
import {
  normalizeActivities,
  normalizeDiscord,
} from "@/lib/status/discord-profile";
import { normalizeSpotify } from "@/lib/lyrics/spotify";
import type { DiscordProfile } from "@/lib/status/status-types";

export default function usePortfolioStatus(initial?: {
  profile: DiscordProfile | null;
  updatedAt: number;
}) {
  if (typeof window !== "undefined") {
    rememberDiscordProfile(initial?.profile ?? null, initial?.updatedAt ?? 0);
  }
  const discord = useSyncExternalStore(
    subscribeDiscordProfile,
    getDiscordProfileSnapshot,
    () => initial?.profile ?? null,
  );
  // The live socket keeps the online status current; the cached profile
  // covers the first paint and any time the socket is down.
  const live = useSyncExternalStore(
    discordStream.subscribe,
    discordStream.getSnapshot,
    discordStream.getServerSnapshot,
  );
  const liveDiscord = useMemo(() => normalizeDiscord(live.data), [live.data]);
  // Activities come only from the live socket, never from a saved profile.
  const activities = useMemo(() => normalizeActivities(live.data), [live.data]);
  useEffect(() => {
    // Save it so the next visit opens on the latest profile.
    if (liveDiscord) rememberDiscordProfile(liveDiscord, live.updatedAt);
  }, [liveDiscord, live.updatedAt]);
  const spotify = useSyncExternalStore(
    spotifyStream.subscribe,
    spotifyStream.getSnapshot,
    spotifyStream.getServerSnapshot,
  );

  return {
    payload: {
      errors: { spotify: spotify.error },
    },
    discord: liveDiscord ?? discord ?? initial?.profile ?? null,
    activities,
    spotify: normalizeSpotify(spotify.data),
    spotifyLoading: !spotify.updatedAt && !spotify.error,
    spotifySyncedAt: spotify.updatedAt,
  };
}
