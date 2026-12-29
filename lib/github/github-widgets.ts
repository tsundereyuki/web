import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  DISCORD_PROFILE_URL,
  normalizeActivities,
  normalizeDiscord,
} from "../status/discord-profile";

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

/* ---------- shadcn/ui-style cards ---------- */

/** Poppins (Latin), embedded: an <img> SVG can't load outside fonts. */
const POPPINS = [400, 500, 600]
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

/**
 * shadcn/ui's zinc theme. The colors follow the reader's GitHub theme through
 * prefers-color-scheme, which works inside an <img> SVG.
 */
const STYLE = `<style>${POPPINS}
.card{fill:#ffffff;stroke:#e4e4e7}.t{fill:#09090b}.m{fill:#71717a}.badge{fill:#f4f4f5;stroke:#e4e4e7}.sep{stroke:#e4e4e7}
@media (prefers-color-scheme:dark){.card{fill:#09090b;stroke:#27272a}.t{fill:#fafafa}.m{fill:#a1a1aa}.badge{fill:#18181b;stroke:#27272a}.sep{stroke:#27272a}}
text{font-family:Poppins,-apple-system,'Segoe UI',Ubuntu,'Helvetica Neue',sans-serif}
</style>`;

type Block = { width: number; height: number; body: string; defs?: string };

const PAD = 24;
const HEADER = 72;

/** A shadcn Card: border, rounded-xl, CardTitle + CardDescription, content. */
function card(
  title: string,
  description: string,
  content: Block,
  height = content.height + HEADER + PAD,
): Block {
  const width = content.width + PAD * 2;
  return {
    width,
    height,
    defs: content.defs,
    body: `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" class="card"/>
<text x="${PAD}" y="${PAD + 14}" font-size="15" font-weight="600" class="t">${escapeXml(title)}</text>
<text x="${PAD}" y="${PAD + 34}" font-size="12" class="m">${escapeXml(description)}</text>
<g transform="translate(${PAD} ${HEADER})">${content.body}</g>`,
  };
}

/** A card made taller: its border rect is the first height in the body. */
function stretch(block: Block, height: number): Block {
  return {
    ...block,
    height,
    body: block.body.replace(
      `height="${block.height - 1}"`,
      `height="${height - 1}"`,
    ),
  };
}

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

/* ---------- Discord ---------- */

const STATUS: Record<string, [string, string]> = {
  online: ["#22c55e", "Online"],
  idle: ["#eab308", "Idle"],
  dnd: ["#ef4444", "Do not disturb"],
  offline: ["#71717a", "Offline"],
};

export async function discordCard(width = 400) {
  const inner = width - PAD * 2;
  const raw = await fetchJson(DISCORD_PROFILE_URL, { cache: "no-store" }).catch(
    () => null,
  );
  const profile = normalizeDiscord(raw);
  const activities = normalizeActivities(raw);
  const name =
    profile?.displayName || profile?.globalName || profile?.username || "Yuki";
  const [dot, statusText] = STATUS[profile?.status ?? ""] ?? STATUS.offline;
  const avatar = await inlineImage(profile?.avatar ?? "");
  const x = avatar ? 52 : 0;

  const lines = activities.length
    ? activities.map((activity, i) => {
        const y = 84 + i * 22;
        const extra = [activity.details, activity.state]
          .filter(Boolean)
          .join(" · ");
        return `<text x="0" y="${y}" font-size="12"><tspan class="m">${escapeXml(activity.type)}</tspan> <tspan class="t" font-weight="500">${escapeXml(clip(activity.name, 20))}</tspan>${extra ? `<tspan class="m"> · ${escapeXml(clip(extra, 24))}</tspan>` : ""}</text>`;
      })
    : [
        `<text x="0" y="84" font-size="12" class="m">${statusText === "Offline" ? "Away from Discord" : "Not doing anything right now"}</text>`,
      ];

  const content: Block = {
    width: inner,
    height: 92 + (lines.length - 1) * 22,
    defs: `<clipPath id="dc-av"><circle cx="20" cy="20" r="20"/></clipPath>`,
    body: `${avatar ? `<image href="${avatar}" x="0" y="0" width="40" height="40" clip-path="url(#dc-av)"/>` : ""}
<text x="${x}" y="17" font-size="15" font-weight="600" class="t">${escapeXml(clip(name, 26))}</text>
${profile?.username ? `<text x="${x}" y="35" font-size="12" class="m">@${escapeXml(profile.username)}</text>` : ""}
<g transform="translate(${inner} 12)">${statusBadge(dot, statusText)}</g>
<line x1="0" x2="${inner}" y1="58.5" y2="58.5" class="sep"/>
${lines.join("\n")}`,
  };
  return card("Discord", "Profile and activity", content);
}

/** A right-aligned outline Badge with a colored dot. */
function statusBadge(dot: string, text: string) {
  const w = 26 + text.length * 6.4;
  return `<rect x="${-w}" y="0" width="${w}" height="22" rx="11" class="badge"/>
<circle cx="${-w + 12}" cy="11" r="3.5" fill="${dot}"/>
<text x="${-w + 20}" y="15" font-size="11" font-weight="500" class="t">${escapeXml(text)}</text>`;
}

/* ---------- Contributions: streak and this year's total ---------- */

type Day = { date: string; count: number };

async function loadContributionDays(years: number[]): Promise<Day[]> {
  const results = await Promise.allSettled(
    years.map((year) =>
      fetchJson(
        `https://github-contributions-api.jogruber.de/v4/${GITHUB_USER}?y=${year}`,
        { next: { revalidate: 300 } },
      ),
    ),
  );
  const days: Day[] = [];
  for (const result of results) {
    if (result.status !== "fulfilled") continue;
    const list = (result.value as { contributions?: unknown }).contributions;
    if (!Array.isArray(list)) continue;
    for (const item of list as { date?: unknown; count?: unknown }[])
      if (typeof item.date === "string" && typeof item.count === "number")
        days.push({ date: item.date, count: item.count });
  }
  return days.sort((a, b) => a.date.localeCompare(b.date));
}

/** Today's date (YYYY-MM-DD) in Yuki's time zone. */
function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(
    new Date(),
  );
}

export function contributionStats(days: Day[], now = today()) {
  const year = now.slice(0, 4);
  const past = days.filter((day) => day.date <= now);
  const total = past
    .filter((day) => day.date.startsWith(year))
    .reduce((sum, day) => sum + day.count, 0);
  // The streak is still alive when today has nothing yet.
  let i = past.length - 1;
  if (i >= 0 && past[i].date === now && past[i].count === 0) i--;
  let current = 0;
  for (; i >= 0 && past[i].count > 0; i--) current++;
  let longest = 0;
  let run = 0;
  for (const day of past) {
    run = day.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  return { year, total, current, longest };
}

export async function contributionsCard(width = 400) {
  const inner = width - PAD * 2;
  const year = Number(today().slice(0, 4));
  const stats = contributionStats(await loadContributionDays([year - 1, year]));
  const cells = [
    [
      String(stats.current),
      "Current streak",
      stats.current === 1 ? "day" : "days",
    ],
    [
      String(stats.longest),
      "Longest streak",
      stats.longest === 1 ? "day" : "days",
    ],
    [stats.total.toLocaleString("en-US"), `In ${stats.year}`, "contributions"],
  ];
  const cell = inner / cells.length;
  const content: Block = {
    width: inner,
    height: 92,
    body: cells
      .map(
        (
          [value, label, unit],
          i,
        ) => `${i ? `<line x1="${(i * cell).toFixed(1)}" x2="${(i * cell).toFixed(1)}" y1="4" y2="84" class="sep"/>` : ""}
<text x="${(i * cell + (i ? 16 : 0)).toFixed(1)}" y="14" font-size="12" class="m">${escapeXml(label)}</text>
<text x="${(i * cell + (i ? 16 : 0)).toFixed(1)}" y="52" font-size="28" font-weight="600" class="t">${escapeXml(value)}</text>
<text x="${(i * cell + (i ? 16 : 0)).toFixed(1)}" y="74" font-size="12" class="m">${escapeXml(unit)}</text>`,
      )
      .join("\n"),
  };
  return card("Contributions", `@${GITHUB_USER} on GitHub`, content);
}

/* ---------- Most used stacks, as badges with icons ---------- */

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

export async function stacksCard(
  stacks: [string, number][],
  limit = 8,
  width = 820,
) {
  const inner = width - PAD * 2;
  const top = stacks.slice(0, limit);
  const total = top.reduce((sum, [, bytes]) => sum + bytes, 0) || 1;
  const icons = await Promise.all(top.map(([name]) => iconPath(name)));
  let x = 0;
  let y = 0;
  const badges = top.map(([name, bytes], i) => {
    const pct = `${((bytes / total) * 100).toFixed(1)}%`;
    const label = clip(name, 14);
    const w = 44 + label.length * 7 + pct.length * 6.2;
    if (x > 0 && x + w > inner) {
      x = 0;
      y += 40;
    }
    const color = LANGUAGE_COLORS[name] ?? "#a1a1aa";
    const icon = icons[i]
      ? `<path transform="translate(${x + 12} ${y + 9}) scale(0.6667)" d="${icons[i]}" fill="${color}"/>`
      : `<circle cx="${x + 20}" cy="${y + 17}" r="5" fill="${color}"/>`;
    const out = `<rect x="${x}" y="${y}" width="${w.toFixed(1)}" height="34" rx="8" class="badge"/>
${icon}
<text x="${x + 34}" y="${y + 22}" font-size="12"><tspan class="t" font-weight="500">${escapeXml(label)}</tspan> <tspan class="m">${pct}</tspan></text>`;
    x += w + 8;
    return out;
  });
  const content: Block = top.length
    ? { width: inner, height: y + 34, body: badges.join("\n") }
    : {
        width: inner,
        height: 20,
        body: `<text x="0" y="14" font-size="12" class="m">No language data right now</text>`,
      };
  return card(
    "Most Used Stacks",
    "By code across my own repositories",
    content,
  );
}

/* ---------- Everything in one image ---------- */

export async function allWidgetsSvg() {
  const [discord, contributions, stacks] = await Promise.all([
    discordCard(404),
    contributionsCard(404),
    loadStacks()
      .catch(() => [] as [string, number][])
      .then((s) => stacksCard(s, 8, 820)),
  ]);
  // Same height for the two cards side by side.
  const rowHeight = Math.max(discord.height, contributions.height);
  const left = stretch(discord, rowHeight);
  const right = stretch(contributions, rowHeight);
  return svgOf([
    { block: left, x: 0, y: 0 },
    { block: right, x: 416, y: 0 },
    { block: stacks, x: 0, y: rowHeight + 12 },
  ]);
}
