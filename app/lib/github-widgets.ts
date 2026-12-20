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

const FONT = `font-family="'Segoe UI',Ubuntu,'Helvetica Neue',sans-serif"`;
const BG = "#0d1117";
const BORDER = "#30363d";
const TEXT = "#e6edf3";
const MUTED = "#8b949e";
const ACCENT = "#f778ba";
const TIMEOUT_MS = 4_000;

export const SVG_HEADERS = {
  "Content-Type": "image/svg+xml; charset=utf-8",
  // camo re-fetches when the cache expires; keep it short for live cards.
  "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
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

function frame(width: number, height: number, body: string, defs = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" ${FONT}>
<defs>${defs}</defs>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" fill="${BG}" stroke="${BORDER}"/>
${body}
</svg>`;
}

/* ---------- Most used stacks ---------- */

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

export function stacksSvg(stacks: [string, number][], limit = 8, width = 400) {
  const top = stacks.slice(0, limit);
  const total = top.reduce((sum, [, bytes]) => sum + bytes, 0) || 1;
  const rows = Math.ceil(top.length / 2);
  const height = 96 + rows * 26;
  let x = 24;
  const bar = top
    .map(([name, bytes]) => {
      const w = Math.max(2, ((width - 48) * bytes) / total);
      const rect = `<rect x="${x.toFixed(1)}" y="56" width="${w.toFixed(1)}" height="8" fill="${LANGUAGE_COLORS[name] ?? MUTED}"/>`;
      x += w;
      return rect;
    })
    .join("");
  const legend = top
    .map(([name, bytes], i) => {
      const lx = 24 + (i % 2) * ((width - 48) / 2);
      const ly = 92 + Math.floor(i / 2) * 26;
      const pct = ((bytes / total) * 100).toFixed(1);
      return `<circle cx="${lx + 5}" cy="${ly - 4}" r="5" fill="${LANGUAGE_COLORS[name] ?? MUTED}"/>
<text x="${lx + 16}" y="${ly}" font-size="13" fill="${TEXT}">${escapeXml(name)} <tspan fill="${MUTED}">${pct}%</tspan></text>`;
    })
    .join("\n");
  const body = top.length
    ? `<clipPath id="bar"><rect x="24" y="56" width="${width - 48}" height="8" rx="4"/></clipPath><g clip-path="url(#bar)">${bar}</g>${legend}`
    : `<text x="24" y="70" font-size="13" fill="${MUTED}">No language data right now</text>`;
  return frame(
    width,
    top.length ? height : 100,
    `<text x="24" y="36" font-size="16" font-weight="600" fill="${ACCENT}">Most Used Stacks</text>\n${body}`,
  );
}

/* ---------- Discord profile + activities + now playing ---------- */

const STATUS_COLORS: Record<string, string> = {
  online: "#23a55a",
  idle: "#f0b232",
  dnd: "#f23f43",
  offline: "#80848e",
};

type Row = { label: string; title: string; sub: string; image: string };

export async function discordSvg() {
  const raw = await fetchJson(DISCORD_PROFILE_URL, { cache: "no-store" }).catch(
    () => null,
  );
  const profile = normalizeDiscord(raw);
  const activities = normalizeActivities(raw);

  const name =
    profile?.displayName || profile?.globalName || profile?.username || "Yuki";
  const status = profile?.status || "offline";

  const rows: Row[] = [];
  for (const activity of activities)
    rows.push({
      label: `${activity.type.toUpperCase()}`,
      title: activity.name,
      sub: [activity.details, activity.state].filter(Boolean).join(" · "),
      image: activity.icon,
    });

  const [avatar, badge, ...images] = await Promise.all([
    inlineImage(profile?.avatar ?? ""),
    inlineImage(profile?.serverTag?.badge ?? ""),
    ...rows.map((row) => inlineImage(row.image)),
  ]);

  const width = 460;
  const rowHeight = 72;
  const headerHeight = 96;
  const height =
    headerHeight + (rows.length ? rows.length * rowHeight + 12 : 44);

  const defs = `<clipPath id="av"><circle cx="56" cy="52" r="32"/></clipPath>
${rows.map((_, i) => `<clipPath id="art${i}"><rect x="24" y="${headerHeight + i * rowHeight + 8}" width="52" height="52" rx="8"/></clipPath>`).join("")}`;

  const tag = profile?.serverTag
    ? `<g transform="translate(104 ${profile.username ? 70 : 62})">
${badge ? `<image href="${badge}" x="0" y="-11" width="14" height="14"/>` : ""}
<text x="${badge ? 18 : 0}" y="0" font-size="12" fill="${MUTED}">${escapeXml(profile.serverTag.tag)}</text></g>`
    : "";

  const header = `${
    avatar
      ? `<image href="${avatar}" x="24" y="20" width="64" height="64" clip-path="url(#av)"/>`
      : `<circle cx="56" cy="52" r="32" fill="${BORDER}"/>`
  }
<circle cx="80" cy="76" r="9" fill="${BG}"/><circle cx="80" cy="76" r="6" fill="${STATUS_COLORS[status] ?? STATUS_COLORS.offline}"/>
<text x="104" y="${profile?.username ? 48 : 58}" font-size="18" font-weight="600" fill="${TEXT}">${escapeXml(clip(name, 26))}</text>
${profile?.username && !profile.serverTag ? `<text x="104" y="70" font-size="13" fill="${MUTED}">@${escapeXml(profile.username)}</text>` : ""}
${tag}
<line x1="24" x2="${width - 24}" y1="${headerHeight - 4}" y2="${headerHeight - 4}" stroke="${BORDER}"/>`;

  const body = rows.length
    ? rows
        .map((row, i) => {
          const y = headerHeight + i * rowHeight + 8;
          const art = images[i]
            ? `<image href="${images[i]}" x="24" y="${y}" width="52" height="52" preserveAspectRatio="xMidYMid slice" clip-path="url(#art${i})"/>`
            : `<rect x="24" y="${y}" width="52" height="52" rx="8" fill="${BORDER}"/>`;
          return `${art}
<text x="90" y="${y + 13}" font-size="10" font-weight="700" letter-spacing="1" fill="${ACCENT}">${escapeXml(row.label)}</text>
<text x="90" y="${y + 32}" font-size="14" font-weight="600" fill="${TEXT}">${escapeXml(clip(row.title, 40))}</text>
<text x="90" y="${y + 49}" font-size="12" fill="${MUTED}">${escapeXml(clip(row.sub, 52))}</text>`;
        })
        .join("\n")
    : `<text x="24" y="${headerHeight + 26}" font-size="13" fill="${MUTED}">${status === "offline" ? "Offline right now" : "Not doing anything right now"}</text>`;

  return frame(width, height, `${header}\n${body}`, defs);
}

/* ---------- Currently playing (Spotify) ---------- */

function formatTime(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export async function nowPlayingSvg() {
  const spotify = await fetchJson(`${API_ORIGIN}/v2/spotify`, {
    cache: "no-store",
  })
    .then(normalizeSpotify)
    .catch(() => null);
  const playing = spotify?.isPlaying === true;
  const art = playing ? await inlineImage(spotify.artwork) : "";
  const width = 460;
  const height = 132;
  const green = "#1db954";
  const defs = `<clipPath id="np-art"><rect x="24" y="44" width="64" height="64" rx="8"/></clipPath>`;
  const label = `<text x="24" y="30" font-size="11" font-weight="700" letter-spacing="1" fill="${playing ? green : MUTED}">${playing ? "● NOW PLAYING ON SPOTIFY" : "NOT PLAYING"}</text>`;
  if (!playing || !spotify)
    return {
      width,
      height: 76,
      svg: frame(
        width,
        76,
        `${label}\n<text x="24" y="56" font-size="14" fill="${TEXT}">Nothing is playing right now</text>`,
      ),
    };
  const ratio =
    spotify.duration > 0
      ? Math.min(1, Math.max(0, spotify.progress / spotify.duration))
      : 0;
  const barX = 104;
  const barW = width - barX - 24;
  const body = `${label}
${art ? `<image href="${art}" x="24" y="44" width="64" height="64" preserveAspectRatio="xMidYMid slice" clip-path="url(#np-art)"/>` : `<rect x="24" y="44" width="64" height="64" rx="8" fill="${BORDER}"/>`}
<text x="${barX}" y="62" font-size="15" font-weight="600" fill="${TEXT}">${escapeXml(clip(spotify.title, 38))}</text>
<text x="${barX}" y="81" font-size="12" fill="${MUTED}">${escapeXml(clip(spotify.artist, 50))}</text>
<rect x="${barX}" y="94" width="${barW}" height="4" rx="2" fill="${BORDER}"/>
<rect x="${barX}" y="94" width="${(barW * ratio).toFixed(1)}" height="4" rx="2" fill="${green}"/>
<text x="${barX}" y="114" font-size="10" fill="${MUTED}">${formatTime(spotify.progress)}</text>
<text x="${barX + barW}" y="114" font-size="10" fill="${MUTED}" text-anchor="end">${formatTime(spotify.duration)}</text>`;
  return { width, height, svg: frame(width, height, body, defs) };
}

/* ---------- Everything in one image ---------- */

function sizeOf(svg: string) {
  const match = /height="(\d+)"/.exec(svg);
  return match ? Number(match[1]) : 0;
}

export async function allWidgetsSvg() {
  const [discord, playing, stacks] = await Promise.all([
    discordSvg(),
    nowPlayingSvg(),
    loadStacks().catch(() => [] as [string, number][]),
  ]);
  const parts = [discord, playing.svg, stacksSvg(stacks, 8, 460)];
  const gap = 12;
  let y = 0;
  const nested = parts
    .map((svg) => {
      const out = svg.replace("<svg ", `<svg x="0" y="${y}" `);
      y += sizeOf(svg) + gap;
      return out;
    })
    .join("\n");
  const height = y - gap;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="${height}" viewBox="0 0 460 ${height}">\n${nested}\n</svg>`;
}
