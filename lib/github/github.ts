import { isRecord, readString } from "../json";
import { FEATURED_REPOSITORY_WHITELIST } from "@/config/portfolio";

type Repo = {
  name: string;
  description: string;
  url: string;
  language: string;
  stars: number;
  /** When it was last pushed to, as GitHub's ISO date. */
  pushedAt: string;
  fork: boolean;
};

export function normalizeRepos(value: unknown): Repo[] {
  if (!Array.isArray(value)) return [];
  const repos = value
    .filter(isRecord)
    .map((repo) => ({
      name: readString(repo, "name") || "Untitled repository",
      description:
        readString(repo, "description") || "A project from my GitHub profile.",
      url: readString(repo, "html_url") || "https://github.com/tsundereyuki",
      language: readString(repo, "language"),
      stars:
        typeof repo.stargazers_count === "number" ? repo.stargazers_count : 0,
      pushedAt: readString(repo, "pushed_at"),
      fork: repo.fork === true,
    }))
    .filter((repo) => !repo.fork);

  if (FEATURED_REPOSITORY_WHITELIST.length === 0) return repos.slice(0, 4);

  const reposByName = new Map(
    repos.map((repo) => [repo.name.toLowerCase(), repo]),
  );
  return FEATURED_REPOSITORY_WHITELIST.map((name) =>
    reposByName.get(name.toLowerCase()),
  )
    .filter((repo): repo is Repo => repo !== undefined)
    .slice(0, 4);
}

/** Every star given to the account's own repositories. */
export function countStars(value: unknown) {
  if (!Array.isArray(value)) return 0;
  return value
    .filter(isRecord)
    .filter((repo) => repo.fork !== true)
    .reduce(
      (sum, { stargazers_count: stars }) =>
        sum + (typeof stars === "number" ? stars : 0),
      0,
    );
}

export function normalizeProfile(value: unknown) {
  if (!isRecord(value) || !readString(value, "login")) return null;
  const count = (key: string) =>
    typeof value[key] === "number" ? value[key] : 0;
  return {
    login: readString(value, "login"),
    name: readString(value, "name") || readString(value, "login"),
    avatar: readString(value, "avatar_url"),
    since: readString(value, "created_at").slice(0, 4),
    repos: count("public_repos"),
    followers: count("followers"),
  };
}

/**
 * The share of each language in the code, biggest first, from bytes per
 * language. Beyond the top few, the rest is added up as "Other".
 */
export function languageShares(value: unknown, most = 5) {
  if (!isRecord(value)) return [];
  const sizes = Object.entries(value)
    .filter(
      (entry): entry is [string, number] =>
        typeof entry[1] === "number" && entry[1] > 0,
    )
    .sort((a, b) => b[1] - a[1]);
  const total = sizes.reduce((sum, [, size]) => sum + size, 0);
  const top = sizes.length > most ? sizes.slice(0, most - 1) : sizes;
  const rest = sizes.slice(top.length);
  if (rest.length)
    top.push(["Other", rest.reduce((sum, [, size]) => sum + size, 0)]);
  return top.map(([name, size]) => ({ name, share: size / total }));
}

const DAY = 86_400_000;

/**
 * The last `weeks` weeks of contributions as complete Sunday–Saturday columns,
 * the current week last. Days are in UTC.
 */
export function activityCells(value: unknown, weeks: number, now = new Date()) {
  const counts = new Map<string, number>();
  if (Array.isArray(value)) {
    for (const day of value) {
      if (
        !isRecord(day) ||
        typeof day.date !== "string" ||
        typeof day.count !== "number" ||
        !Number.isFinite(day.count) ||
        day.count < 0
      )
        continue;
      counts.set(day.date, Math.floor(day.count));
    }
  }
  const today = now.toISOString().slice(0, 10);
  const start = Date.parse(today) - (now.getUTCDay() + (weeks - 1) * 7) * DAY;
  const days = Array.from({ length: weeks * 7 }, (_, index) => {
    const key = new Date(start + index * DAY).toISOString().slice(0, 10);
    const future = key > today;
    return { key, count: future ? 0 : (counts.get(key) ?? 0), future };
  });
  const peak = Math.max(1, ...days.map((day) => day.count));
  return days.map((day) => ({
    ...day,
    level: Math.ceil((day.count / peak) * 4),
  }));
}
