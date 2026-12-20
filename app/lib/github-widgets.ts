import { readFileSync } from "node:fs";
import { join } from "node:path";
import { API_ORIGIN } from "./api-origin";
import {
  DISCORD_PROFILE_URL,
  normalizeActivities,
  normalizeDiscord,
} from "./discord-profile";
import { normalizeSpotify } from "./spotify";

/**
 * SVG cards for the GitHub profile README. GitHub serves README images through
 * its camo proxy, which blocks images an SVG links to, so every picture is
 * inlined as a data URI.
 */

const TIMEOUT_MS = 4_000;

export const SVG_HEADERS = {
  "Content-Type": "image/svg+xml; charset=utf-8",
  // GitHub's camo proxy and Vercel's CDN must not keep a copy, so every
  // README view fetches the card fresh (what's playing right now).
  "Cache-Control": "no-cache, no-store, must-revalidate, max-age=0",
  "CDN-Cache-Control": "no-store",
  Pragma: "no-cache",
  Expires: "0",
};

export function escapeXml(value: string) {
  return value.replace(
    /[<>&"']/g,
    (c) =>
      ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        '"': "&quot;",
        "'": "&apos;",
      })[c]!,
  );
}

/** Cuts text to about `max` Latin letters; wide (CJK) characters count twice. */
function clip(value: string, max: number) {
  let used = 0;
  let out = "";
  for (const char of value) {
    used +=
      /[\u1100-\uffdc]/.test(char) && !/[\u0e00-\u0e7f]/.test(char) ? 2 : 1;
    if (used > max - 1) return `${out}…`;
    out += char;
  }
  return value;
}

async function fetchJson(url: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Upstream returned ${response.status}`);
  return response.json();
}

/** An image as a data URI, or "" when it can't be fetched. */
async function inlineImage(url: string): Promise<string> {
  if (!/^https:\/\//.test(url)) return "";
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: 3600 },
    });
    const type = response.headers.get("content-type") ?? "";
    if (!response.ok || !type.startsWith("image/")) return "";
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length > 400_000) return "";
    return `data:${type};base64,${bytes.toString("base64")}`;
  } catch {
    return "";
  }
}

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572A5",
  Rust: "#dea584",
  Go: "#00ADD8",
  HTML: "#e34c26",
  CSS: "#563d7c",
  SCSS: "#c6538c",
  Shell: "#89e051",
  Lua: "#000080",
  "C#": "#178600",
  "C++": "#f34b7d",
  C: "#555555",
  Java: "#b07219",
  Kotlin: "#A97BFF",
  Swift: "#F05138",
  Vue: "#41b883",
  Svelte: "#ff3e00",
  Astro: "#ff5a03",
  MDX: "#fcb32c",
  PHP: "#4F5D95",
  Ruby: "#701516",
  Dart: "#00B4AB",
};

const GITHUB_USER = "tsundereyuki";
const githubHeaders = {
  Accept: "application/vnd.github+json",
  "User-Agent": "rynni-profile-widget",
  ...(process.env.GITHUB_TOKEN
    ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
    : {}),
};

type Repo = {
  name: string;
  fork: boolean;
  archived: boolean;
  languages_url: string;
};

/** Bytes of code per language across the user's own (non-fork) repos. */
export async function loadStacks(): Promise<[string, number][]> {
  const repos = (await fetchJson(
    `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&type=owner`,
    { headers: githubHeaders, next: { revalidate: 3600 } },
  )) as Repo[];
  const totals = new Map<string, number>();
  const results = await Promise.allSettled(
    repos
      .filter((repo) => !repo.fork && !repo.archived)
      .map(
        (repo) =>
          fetchJson(repo.languages_url, {
            headers: githubHeaders,
            next: { revalidate: 3600 },
          }) as Promise<Record<string, number>>,
      ),
  );
  for (const result of results) {
    if (result.status !== "fulfilled") continue;
    for (const [name, bytes] of Object.entries(result.value))
      totals.set(name, (totals.get(name) ?? 0) + bytes);
  }
  return [...totals].sort((a, b) => b[1] - a[1]);
}

/* ---------- Plain, text-like layout ---------- */

/**
 * Transparent background, and colors that follow the reader's GitHub theme
 * through prefers-color-scheme (which works inside an <img> SVG).
 */
/** Poppins (Latin), embedded: an <img> SVG can't load outside fonts. */
const POPPINS = [400, 600, 700]
  .map((weight) => {
    try {
      const data = readFileSync(
        join(
          process.cwd(),
          `app/fonts/files/poppins/poppins-latin-${weight}-normal.woff2`,
        ),
      ).toString("base64");
      return `@font-face{font-family:Poppins;font-weight:${weight};src:url(data:font/woff2;base64,${data}) format("woff2")}`;
    } catch {
      return "";
    }
  })
  .join("");

const STYLE = `<style>${POPPINS}
.t{fill:#1f2328}.m{fill:#59636e}.a{fill:#bf3989}.g{fill:#1a7f37}.track{fill:#d1d9e0}
@media (prefers-color-scheme:dark){.t{fill:#e6edf3}.m{fill:#9198a1}.a{fill:#f778ba}.g{fill:#3fb950}.track{fill:#30363d}}
text{font-family:Poppins,-apple-system,'Segoe UI',Ubuntu,'Helvetica Neue',sans-serif}
</style>`;

type Block = { width: number; height: number; body: string; defs?: string };

function svgOf(blocks: { block: Block; x: number; y: number }[]) {
  const width = Math.max(...blocks.map(({ block, x }) => x + block.width));
  const height = Math.max(...blocks.map(({ block, y }) => y + block.height));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
${STYLE}<defs>${blocks.map(({ block }) => block.defs ?? "").join("")}</defs>
${blocks.map(({ block, x, y }) => `<g transform="translate(${x} ${y})">${block.body}</g>`).join("\n")}
</svg>`;
}

export function single(block: Block) {
  return svgOf([{ block, x: 0, y: 0 }]);
}

const heading = (text: string, cls = "a") =>
  `<text x="0" y="14" font-size="12" font-weight="700" letter-spacing="1" class="${cls}">${escapeXml(text)}</text>`;

/* ---------- Discord ---------- */

const STATUS: Record<string, [string, string]> = {
  online: ["#23a55a", "Online"],
  idle: ["#f0b232", "Idle"],
  dnd: ["#f23f43", "Do not disturb"],
  offline: ["#80848e", "Offline"],
};

export async function discordBlock(width = 400): Promise<Block> {
  const raw = await fetchJson(DISCORD_PROFILE_URL, { cache: "no-store" }).catch(
    () => null,
  );
  const profile = normalizeDiscord(raw);
  const activities = normalizeActivities(raw);
  const name =
    profile?.displayName || profile?.globalName || profile?.username || "Yuki";
  const [dot, statusText] = STATUS[profile?.status ?? ""] ?? STATUS.offline;
  const avatar = await inlineImage(profile?.avatar ?? "");

  const lines = activities.length
    ? activities.map((activity, i) => {
        const y = 92 + i * 22;
        const extra = [activity.details, activity.state]
          .filter(Boolean)
          .join(" · ");
        return `<text x="0" y="${y}" font-size="13"><tspan class="m">${escapeXml(activity.type)}</tspan> <tspan class="t" font-weight="600">${escapeXml(clip(activity.name, 22))}</tspan>${extra ? `<tspan class="m"> · ${escapeXml(clip(extra, 30))}</tspan>` : ""}</text>`;
      })
    : [
        `<text x="0" y="92" font-size="13" class="m">${statusText === "Offline" ? "Away from Discord" : "Not doing anything right now"}</text>`,
      ];

  const body = `${heading("DISCORD")}
${avatar ? `<image href="${avatar}" x="0" y="26" width="40" height="40" clip-path="url(#dc-av)"/>` : ""}
<text x="${avatar ? 52 : 0}" y="44" font-size="16" font-weight="600" class="t">${escapeXml(clip(name, 28))}</text>
<circle cx="${(avatar ? 52 : 0) + 4}" cy="58" r="4" fill="${dot}"/>
<text x="${(avatar ? 52 : 0) + 14}" y="62" font-size="12" class="m">${statusText}${profile?.username ? ` · @${escapeXml(profile.username)}` : ""}</text>
${lines.join("\n")}`;
  return {
    width,
    height: 100 + Math.max(0, lines.length - 1) * 22,
    body,
    defs: `<clipPath id="dc-av"><circle cx="20" cy="46" r="20"/></clipPath>`,
  };
}

/* ---------- Currently playing (Spotify) ---------- */

function formatTime(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export async function spotifyBlock(width = 400): Promise<Block> {
  const spotify = await fetchJson(`${API_ORIGIN}/v2/spotify`, {
    cache: "no-store",
  })
    .then(normalizeSpotify)
    .catch(() => null);
  if (!spotify?.isPlaying)
    return {
      width,
      height: 50,
      body: `${heading("SPOTIFY", "m")}
<text x="0" y="42" font-size="13" class="m">Not listening to anything</text>`,
    };
  const art = await inlineImage(spotify.artwork);
  const x = art ? 52 : 0;
  const barW = width - x;
  const ratio =
    spotify.duration > 0
      ? Math.min(1, Math.max(0, spotify.progress / spotify.duration))
      : 0;
  return {
    width,
    height: 100,
    defs: `<clipPath id="sp-art"><rect x="0" y="26" width="40" height="40" rx="6"/></clipPath>`,
    body: `${heading("● LISTENING ON SPOTIFY", "g")}
${art ? `<image href="${art}" x="0" y="26" width="40" height="40" preserveAspectRatio="xMidYMid slice" clip-path="url(#sp-art)"/>` : ""}
<text x="${x}" y="44" font-size="15" font-weight="600" class="t">${escapeXml(clip(spotify.title, 34))}</text>
<text x="${x}" y="62" font-size="12" class="m">${escapeXml(clip(spotify.artist, 44))}</text>
<rect x="${x}" y="76" width="${barW}" height="3" rx="1.5" class="track"/>
<rect x="${x}" y="76" width="${(barW * ratio).toFixed(1)}" height="3" rx="1.5" class="g">${
      spotify.duration > spotify.progress
        ? `<animate attributeName="width" from="${(barW * ratio).toFixed(1)}" to="${barW}" dur="${((spotify.duration - spotify.progress) / 1000).toFixed(1)}s" fill="freeze"/>`
        : ""
    }</rect>
<text x="${x}" y="94" font-size="10" class="m">${formatTime(spotify.progress)}</text>
<text x="${width}" y="94" font-size="10" class="m" text-anchor="end">${formatTime(spotify.duration)}</text>`,
  };
}

/* ---------- Most used stacks, with icons ---------- */

/** simple-icons slugs where the GitHub language name doesn't map directly. */
const ICON_SLUGS: Record<string, string> = {
  "C#": "dotnet",
  "C++": "cplusplus",
  HTML: "html5",
  Shell: "gnubash",
  Dockerfile: "docker",
  "Vim Script": "vim",
  "Jupyter Notebook": "jupyter",
};

/** The icon's path data from simple-icons (24×24), or "" when unknown. */
async function iconPath(language: string): Promise<string> {
  const slug =
    ICON_SLUGS[language] ?? language.toLowerCase().replace(/[^a-z0-9]/g, "");
  try {
    const response = await fetch(
      `https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/${slug}.svg`,
      { signal: AbortSignal.timeout(TIMEOUT_MS), next: { revalidate: 86400 } },
    );
    if (!response.ok) return "";
    const match = /<path d="([^"]+)"/.exec(await response.text());
    return match && /^[\d\s.,a-zA-Z-]+$/.test(match[1]) ? match[1] : "";
  } catch {
    return "";
  }
}

export async function stacksBlock(
  stacks: [string, number][],
  limit = 8,
  width = 820,
): Promise<Block> {
  const top = stacks.slice(0, limit);
  if (!top.length)
    return {
      width,
      height: 50,
      body: `${heading("MOST USED STACKS")}<text x="0" y="42" font-size="13" class="m">No language data right now</text>`,
    };
  const total = top.reduce((sum, [, bytes]) => sum + bytes, 0) || 1;
  const icons = await Promise.all(top.map(([name]) => iconPath(name)));
  const columns = Math.max(1, Math.min(top.length, Math.floor(width / 150)));
  const cell = width / columns;
  const items = top
    .map(([name, bytes], i) => {
      const x = (i % columns) * cell;
      const y = 30 + Math.floor(i / columns) * 30;
      const color = LANGUAGE_COLORS[name] ?? "#8b949e";
      const pct = ((bytes / total) * 100).toFixed(1);
      const icon = icons[i]
        ? `<path transform="translate(${x} ${y}) scale(0.75)" d="${icons[i]}" fill="${color}"/>`
        : `<circle cx="${x + 9}" cy="${y + 9}" r="7" fill="${color}"/>`;
      return `${icon}
<text x="${x + 26}" y="${y + 14}" font-size="13"><tspan class="t" font-weight="600">${escapeXml(clip(name, 12))}</tspan> <tspan class="m">${pct}%</tspan></text>`;
    })
    .join("\n");
  return {
    width,
    height: 30 + Math.ceil(top.length / columns) * 30,
    body: `${heading("MOST USED STACKS")}\n${items}`,
  };
}

/* ---------- Everything in one image ---------- */

export async function allWidgetsSvg() {
  const [discord, spotify, stacks] = await Promise.all([
    discordBlock(400),
    spotifyBlock(400),
    loadStacks()
      .catch(() => [] as [string, number][])
      .then((s) => stacksBlock(s, 8, 820)),
  ]);
  const top = Math.max(discord.height, spotify.height) + 20;
  return svgOf([
    { block: discord, x: 0, y: 0 },
    { block: spotify, x: 420, y: 0 },
    { block: stacks, x: 0, y: top },
  ]);
}
