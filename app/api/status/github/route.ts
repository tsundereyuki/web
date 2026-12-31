import {
  NO_STORE_HEADERS,
  statusCacheHeaders,
} from "@/lib/status/status-handler";

import { isRecord } from "@/lib/json";

const GITHUB_USER = "tsundereyuki";
const GITHUB_API = "https://api.github.com";
const GITHUB_REPOS_URL = `${GITHUB_API}/users/${GITHUB_USER}/repos?sort=updated&direction=desc&per_page=100`;
const GITHUB_TIMEOUT_MS = 5_000;
const REPOSITORY_CACHE_SECONDS = 900;
const CONTRIBUTION_CACHE_SECONDS = 300;
/** Languages take a request per repository, and barely change. */
const LANGUAGE_CACHE_SECONDS = 86_400;
const LANGUAGE_REPOSITORIES = 12;
const githubHeaders = {
  Accept: "application/vnd.github+json",
  "User-Agent": "rynni-profile-widget",
  ...(process.env.GITHUB_TOKEN
    ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
    : {}),
};

async function fetchGitHub(
  url: string,
  revalidate: number,
  authenticated = true,
): Promise<unknown> {
  const response = await fetch(url, {
    cache: "force-cache",
    headers: authenticated ? githubHeaders : { Accept: "application/json" },
    next: { revalidate },
    signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
  });

  if (!response.ok) throw new Error(`Upstream returned ${response.status}`);
  return (await response.json()) as unknown;
}

/** Bytes of code per language, over the account's own repositories. */
async function fetchLanguages(repos: unknown) {
  if (!Array.isArray(repos)) return {};
  const names = repos
    .filter(isRecord)
    .filter((repo) => repo.fork !== true && typeof repo.name === "string")
    .slice(0, LANGUAGE_REPOSITORIES)
    .map((repo) => repo.name as string);
  const totals: Record<string, number> = {};
  const results = await Promise.allSettled(
    names.map((name) =>
      fetchGitHub(
        `${GITHUB_API}/repos/${GITHUB_USER}/${encodeURIComponent(name)}/languages`,
        LANGUAGE_CACHE_SECONDS,
      ),
    ),
  );
  for (const result of results) {
    if (result.status !== "fulfilled" || !isRecord(result.value)) continue;
    for (const [language, size] of Object.entries(result.value))
      if (typeof size === "number")
        totals[language] = (totals[language] ?? 0) + size;
  }
  return totals;
}

export async function GET() {
  const loadRepos = fetchGitHub(GITHUB_REPOS_URL, REPOSITORY_CACHE_SECONDS);
  const [repos, languages, profile, contributions] = await Promise.allSettled([
    loadRepos,
    loadRepos.then(fetchLanguages),
    fetchGitHub(`${GITHUB_API}/users/${GITHUB_USER}`, REPOSITORY_CACHE_SECONDS),
    // The last year up to today.
    fetchGitHub(
      `https://github-contributions-api.jogruber.de/v4/${GITHUB_USER}?y=last`,
      CONTRIBUTION_CACHE_SECONDS,
      false,
    ).then((value) => {
      if (!isRecord(value) || !Array.isArray(value.contributions))
        throw new Error("Invalid contribution calendar");
      return value.contributions;
    }),
  ]);

  return Response.json(
    {
      profile: profile.status === "fulfilled" ? profile.value : null,
      repos: repos.status === "fulfilled" ? repos.value : [],
      languages: languages.status === "fulfilled" ? languages.value : {},
      contributions:
        contributions.status === "fulfilled" ? contributions.value : null,
      updatedAt: Date.now(),
    },
    {
      headers: [repos, profile, contributions].every(
        ({ status }) => status === "fulfilled",
      )
        ? statusCacheHeaders(60)
        : NO_STORE_HEADERS,
    },
  );
}
