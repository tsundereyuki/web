import { API_ORIGIN } from "../api-origin";
import { isRecord, readNumber, readString } from "../json";
import type {
  DiscordActivityView,
  DiscordProfile,
  ServerTag,
} from "./status-types";

export const DISCORD_PROFILE_URL = `${API_ORIGIN}/v2/discord/user/1`;
export const DISCORD_PROFILE_TTL_MS = 24 * 60 * 60 * 1000;
const DISCORD_PROFILE_TIMEOUT_MS = 2_500;

export function isDiscordProfileFresh(savedAt: number, now = Date.now()) {
  return (
    Number.isFinite(savedAt) &&
    now >= savedAt &&
    now - savedAt < DISCORD_PROFILE_TTL_MS
  );
}

const CLIENTS = ["mobile", "desktop", "web"] as const;

/**
 * Discord can report a status while no client is connected, so the status only
 * counts when the mobile, desktop or web flag is true; otherwise it's "offline".
 * Payloads without any of those flags (such as a cached, already normalized
 * profile) keep the status they carry.
 */
function activeStatus(record: Record<string, unknown>) {
  const status = readString(record, "status");
  const flags = CLIENTS.filter((client) => typeof record[client] === "boolean");
  if (!flags.length) return status;
  return flags.some((client) => record[client] === true) ? status : "offline";
}

const BADGE_ORIGIN = "https://cdn.discordapp.com/clan-badges/";

/**
 * The Server Tag from the API's `primaryGuild`, or from an already normalized
 * (cached) profile's `serverTag`. The badge URL is
 * clan-badges/<identityGuildId>/<badge>.png?size=32; both parts are checked
 * before they go into the URL.
 */
function readServerTag(record: Record<string, unknown>): ServerTag | null {
  const guild = isRecord(record.primaryGuild)
    ? record.primaryGuild
    : isRecord(record.primary_guild)
      ? record.primary_guild
      : null;
  if (guild) {
    if (guild.identityEnabled === false || guild.identity_enabled === false)
      return null;
    const tag = readString(guild, "tag").trim();
    if (!tag) return null;
    const guildId = readString(guild, "identityGuildId", "identity_guild_id");
    const badge = readString(guild, "badge");
    return /^\d+$/.test(guildId) && /^[a-f0-9]+$/i.test(badge)
      ? { tag, badge: `${BADGE_ORIGIN}${guildId}/${badge}.png?size=32` }
      : { tag };
  }
  if (!isRecord(record.serverTag)) return null;
  const tag = readString(record.serverTag, "tag").trim();
  if (!tag) return null;
  const badge = readString(record.serverTag, "badge");
  return badge.startsWith(BADGE_ORIGIN) ? { tag, badge } : { tag };
}

export function normalizeDiscord(value: unknown): DiscordProfile | null {
  if (!isRecord(value)) return null;
  let record = value;
  if (isRecord(record.discord)) record = record.discord;
  if (isRecord(record.data)) record = record.data;
  const username = readString(record, "username");
  const displayName = readString(record, "displayName", "display_name");
  const globalName = readString(record, "globalName", "global_name");
  const avatar = readString(record, "avatar", "avatarUrl", "avatar_url");
  const status = activeStatus(record);
  const serverTag = readServerTag(record);
  if (!username && !displayName && !globalName && !avatar) return null;
  return {
    ...(username ? { username } : {}),
    ...(displayName ? { displayName } : {}),
    ...(globalName ? { globalName } : {}),
    ...(avatar ? { avatar } : {}),
    ...(status ? { status } : {}),
    ...(serverTag ? { serverTag } : {}),
  };
}

const ACTIVITY_TYPES = new Set([
  "Playing",
  "Watching",
  "Listening",
  "Competing",
  "Streaming",
]);
const MAX_ACTIVITIES = 3;

/**
 * An activity's image as a URL. The API passes Discord's asset reference on:
 * a CDN URL, an application asset id ("1447…", under the app's assets), or a
 * proxied external image ("mp:external/…", on media.discordapp.net). Anything
 * else gets the type's own icon.
 */
export function activityIcon(icon: string, applicationId: string): string {
  if (icon.startsWith("https://cdn.discordapp.com/")) return icon;
  if (icon.startsWith("mp:"))
    return `https://media.discordapp.net/${icon.slice(3)}`;
  if (/^\d+$/.test(icon) && /^\d+$/.test(applicationId))
    return `https://cdn.discordapp.com/app-assets/${applicationId}/${icon}.png`;
  return "";
}

/**
 * What Yuki is doing on Discord (playing, watching…), from the live presence:
 * Spotify and the custom status come separately and aren't in the list. Empty
 * while offline. Never read from a cached profile, which would show what was
 * going on when it was saved.
 */
export function normalizeActivities(value: unknown): DiscordActivityView[] {
  if (!isRecord(value)) return [];
  let record = value;
  if (isRecord(record.discord)) record = record.discord;
  if (isRecord(record.data)) record = record.data;
  if (activeStatus(record) === "offline" || !Array.isArray(record.activities))
    return [];
  const activities: DiscordActivityView[] = [];
  for (const [index, item] of record.activities.entries()) {
    if (!isRecord(item)) continue;
    const name = readString(item, "name").trim();
    const type = readString(item, "type");
    if (!name || !ACTIVITY_TYPES.has(type)) continue;
    const start = isRecord(item.timestamps)
      ? readNumber(item.timestamps, "start")
      : 0;
    activities.push({
      key: `${readString(item, "applicationId") || name}:${index}`,
      name,
      type,
      details: readString(item, "details").trim(),
      state: readString(item, "state").trim(),
      icon: activityIcon(
        readString(item, "icon"),
        readString(item, "applicationId"),
      ),
      start,
    });
    if (activities.length === MAX_ACTIVITIES) break;
  }
  return activities;
}

export async function loadDiscordProfile(now = Date.now()) {
  try {
    const response = await fetch(DISCORD_PROFILE_URL, {
      next: { revalidate: DISCORD_PROFILE_TTL_MS / 1000 },
      // The home page streams this in; a slow API must not hold the stream
      // open. The client fills the profile in from its cache or /api/status.
      signal: AbortSignal.timeout(DISCORD_PROFILE_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const profile = normalizeDiscord(await response.json());
    if (!profile) return null;
    const sourceTime = Date.parse(response.headers.get("date") ?? "");
    return {
      profile,
      updatedAt: Number.isFinite(sourceTime) ? sourceTime : now,
    };
  } catch {
    return null;
  }
}
