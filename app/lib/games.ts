import { isRecord } from "./json";

/**
 * Game info for the markdown `<Game>` tag, merged from three databases:
 * IGDB (Twitch), RAWG and the Steam store. Steam needs no key; IGDB and RAWG
 * join in once their keys are set:
 *   IGDB_CLIENT_ID, IGDB_CLIENT_SECRET  (a Twitch application, dev.twitch.tv)
 *   RAWG_API_KEY                        (rawg.io/apidocs)
 */

export type GameSource = "IGDB" | "RAWG" | "Steam";

export type GameInfo = {
  name: string;
  /** Square-ish art for the inline icon. */
  icon: string | null;
  /** Wide art for the top of the dialog. */
  banner: string | null;
  summary: string | null;
  /** ISO date (YYYY-MM-DD) when known. */
  released: string | null;
  developers: string[];
  publishers: string[];
  genres: string[];
  platforms: string[];
  rating: { source: string; score: number; url?: string } | null;
  website: string | null;
  /** The game's page on each database it was found in. */
  links: { source: GameSource; url: string }[];
};

export type GameQuery = {
  name?: string;
  steam?: string;
  igdb?: string;
  rawg?: string;
};

/** What one database knows; merged in the order IGDB, RAWG, Steam. */
type Partial = Omit<GameInfo, "links" | "name"> & {
  name: string;
  link: { source: GameSource; url: string };
};

const TIMEOUT_MS = 6_000;
const DAY = 86_400;

const strings = (value: unknown, key = "name") =>
  Array.isArray(value)
    ? value
        .map((item) =>
          typeof item === "string"
            ? item
            : isRecord(item) && typeof item[key] === "string"
              ? item[key]
              : null,
        )
        .filter((item): item is string => !!item)
    : [];

const text = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : null;

/** Lowercase letters and digits only, so "Celeste™" matches "celeste". */
export const foldName = (name: string) =>
  name
    // Before NFKD, which would turn ™ into "TM".
    .replace(/[™®©]/g, "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");

/** The result whose name matches exactly, or else the first. */
function bestMatch<T>(items: T[], name: string, nameOf: (item: T) => unknown) {
  const wanted = foldName(name);
  return (
    items.find((item) => {
      const value = nameOf(item);
      return typeof value === "string" && foldName(value) === wanted;
    }) ?? items[0]
  );
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

/** Steam's descriptions carry HTML entities and the odd tag. */
function plain(html: string) {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&(#\d+|#x[\da-f]+|\w+);/gi, (match, code: string) => {
      if (code[0] === "#")
        return String.fromCodePoint(
          code[1].toLowerCase() === "x"
            ? parseInt(code.slice(2), 16)
            : Number(code.slice(1)),
        );
      return ENTITIES[code.toLowerCase()] ?? match;
    })
    .trim();
}

function isoDate(value: unknown) {
  if (typeof value === "number")
    return new Date(value * 1000).toISOString().slice(0, 10);
  if (typeof value !== "string" || !value.trim()) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  // Steam writes "25 Jan, 2018" (or "Coming soon").
  const time = Date.parse(`${value.replace(",", "")} UTC`);
  return Number.isNaN(time) ? null : new Date(time).toISOString().slice(0, 10);
}

async function getJson(url: string, init: RequestInit = {}) {
  const response = await fetch(url, {
    ...init,
    headers: { Accept: "application/json", ...init.headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return (await response.json()) as unknown;
}

// Steam ----------------------------------------------------------------------

const STEAM_ART =
  "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps";

async function steamSearch(name: string) {
  const body = await getJson(
    `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(name)}&l=english&cc=US`,
    { cache: "force-cache", next: { revalidate: DAY } },
  );
  const items =
    isRecord(body) && Array.isArray(body.items)
      ? body.items.filter(isRecord)
      : [];
  const match = items.length
    ? bestMatch(items, name, (item) => item.name)
    : undefined;
  return match && (typeof match.id === "number" || typeof match.id === "string")
    ? String(match.id)
    : null;
}

async function steamGame(id: string): Promise<Partial | null> {
  const body = await getJson(
    `https://store.steampowered.com/api/appdetails?appids=${id}&l=english&cc=US`,
    { cache: "force-cache", next: { revalidate: DAY } },
  );
  const entry = isRecord(body) ? body[id] : null;
  if (!isRecord(entry) || entry.success !== true || !isRecord(entry.data))
    return null;
  const game = entry.data;
  const name = text(game.name);
  if (!name) return null;
  const platforms = isRecord(game.platforms) ? game.platforms : {};
  const metacritic = isRecord(game.metacritic) ? game.metacritic : null;
  return {
    name,
    // The tall library capsule crops to a square better than the wide header.
    icon: `${STEAM_ART}/${id}/library_600x900.jpg`,
    banner: text(game.header_image),
    summary:
      text(game.short_description) && plain(String(game.short_description)),
    released: isoDate(
      isRecord(game.release_date) ? game.release_date.date : null,
    ),
    developers: strings(game.developers),
    publishers: strings(game.publishers),
    genres: strings(game.genres, "description"),
    platforms: [
      platforms.windows && "Windows",
      platforms.mac && "macOS",
      platforms.linux && "Linux",
    ].filter((item): item is string => typeof item === "string"),
    rating:
      metacritic && typeof metacritic.score === "number"
        ? {
            source: "Metacritic",
            score: metacritic.score,
            url: text(metacritic.url) ?? undefined,
          }
        : null,
    website: text(game.website),
    link: { source: "Steam", url: `https://store.steampowered.com/app/${id}` },
  };
}

// RAWG -----------------------------------------------------------------------

async function rawgSearch(name: string, key: string) {
  const body = await getJson(
    `https://api.rawg.io/api/games?key=${key}&search=${encodeURIComponent(name)}&search_precise=true&page_size=5`,
    { cache: "force-cache", next: { revalidate: DAY } },
  );
  const results =
    isRecord(body) && Array.isArray(body.results)
      ? body.results.filter(isRecord)
      : [];
  const match = results.length
    ? bestMatch(results, name, (item) => item.name)
    : undefined;
  return match && typeof match.slug === "string" ? match.slug : null;
}

async function rawgGame(slug: string, key: string): Promise<Partial | null> {
  const body = await getJson(
    `https://api.rawg.io/api/games/${encodeURIComponent(slug)}?key=${key}`,
    { cache: "force-cache", next: { revalidate: DAY } },
  );
  if (!isRecord(body)) return null;
  const name = text(body.name);
  if (!name) return null;
  const platforms = Array.isArray(body.platforms)
    ? body.platforms
        .map((item) => (isRecord(item) ? item.platform : null))
        .filter(isRecord)
    : [];
  // The first paragraph is a summary; the rest is a long article.
  const description = text(body.description_raw)?.split(/\n\s*\n/)[0] ?? null;
  return {
    name,
    icon: text(body.background_image),
    banner: text(body.background_image),
    summary: description,
    released: isoDate(body.released),
    developers: strings(body.developers),
    publishers: strings(body.publishers),
    genres: strings(body.genres),
    platforms: strings(platforms),
    rating:
      typeof body.metacritic === "number"
        ? { source: "Metacritic", score: body.metacritic }
        : null,
    website: text(body.website),
    link: {
      source: "RAWG",
      url: `https://rawg.io/games/${typeof body.slug === "string" ? body.slug : slug}`,
    },
  };
}

// IGDB -----------------------------------------------------------------------

let igdbToken: { value: string; expires: number } | null = null;

async function igdbAuth(id: string, secret: string) {
  if (igdbToken && igdbToken.expires > Date.now()) return igdbToken.value;
  const body = await getJson(
    `https://id.twitch.tv/oauth2/token?client_id=${encodeURIComponent(id)}&client_secret=${encodeURIComponent(secret)}&grant_type=client_credentials`,
    { method: "POST", cache: "no-store" },
  );
  if (!isRecord(body) || typeof body.access_token !== "string")
    throw new Error("IGDB sign-in failed");
  const seconds = typeof body.expires_in === "number" ? body.expires_in : 3600;
  // Renew a minute early.
  igdbToken = {
    value: body.access_token,
    expires: Date.now() + (seconds - 60) * 1000,
  };
  return igdbToken.value;
}

const IGDB_FIELDS =
  "fields name,slug,url,summary,first_release_date,total_rating,cover.image_id,artworks.image_id,screenshots.image_id,genres.name,platforms.name,involved_companies.company.name,involved_companies.developer,involved_companies.publisher;";

const igdbImage = (size: string, id: unknown) =>
  typeof id === "string"
    ? `https://images.igdb.com/igdb/image/upload/t_${size}/${id}.jpg`
    : null;

const firstImage = (value: unknown) =>
  Array.isArray(value) && isRecord(value[0]) ? value[0].image_id : undefined;

async function igdbGame(
  find: { slug?: string; name?: string },
  id: string,
  secret: string,
): Promise<Partial | null> {
  const token = await igdbAuth(id, secret);
  const where = find.slug
    ? /^\d+$/.test(find.slug)
      ? `where id = ${find.slug}; limit 1;`
      : `where slug = "${find.slug}"; limit 1;`
    : `search "${(find.name ?? "").replace(/["\\]/g, "")}"; limit 10;`;
  // A POST, which fetch's data cache doesn't keep; the route caches instead.
  const body = await getJson("https://api.igdb.com/v4/games", {
    method: "POST",
    cache: "no-store",
    headers: {
      "Client-ID": id,
      Authorization: `Bearer ${token}`,
      "Content-Type": "text/plain",
    },
    body: `${IGDB_FIELDS} ${where}`,
  });
  const results = Array.isArray(body) ? body.filter(isRecord) : [];
  if (!results.length) return null;
  const game = find.name
    ? bestMatch(results, find.name, (item) => item.name)
    : results[0];
  const name = text(game.name);
  if (!name) return null;
  const companies = Array.isArray(game.involved_companies)
    ? game.involved_companies.filter(isRecord)
    : [];
  const companyNames = (role: "developer" | "publisher") =>
    companies
      .filter((item) => item[role] === true && isRecord(item.company))
      .map((item) => text((item.company as Record<string, unknown>).name))
      .filter((item): item is string => !!item);
  const cover = isRecord(game.cover) ? game.cover.image_id : undefined;
  const wide = firstImage(game.artworks) ?? firstImage(game.screenshots);
  return {
    name,
    // t_thumb is a 90×90 square crop of the cover.
    icon: igdbImage("thumb_2x", cover) ?? igdbImage("thumb", cover),
    banner: igdbImage("screenshot_med", wide) ?? igdbImage("cover_big", cover),
    summary: text(game.summary),
    released: isoDate(game.first_release_date),
    developers: companyNames("developer"),
    publishers: companyNames("publisher"),
    genres: strings(game.genres),
    platforms: strings(game.platforms),
    rating:
      typeof game.total_rating === "number"
        ? { source: "IGDB", score: Math.round(game.total_rating) }
        : null,
    website: null,
    link: {
      source: "IGDB",
      url:
        text(game.url) ??
        `https://www.igdb.com/games/${typeof game.slug === "string" ? game.slug : ""}`,
    },
  };
}

// Merging --------------------------------------------------------------------

/** Each field from the first database that has it (IGDB, RAWG, then Steam). */
export function mergeGame(parts: Partial[], name?: string): GameInfo | null {
  if (!parts.length) return null;
  const first = <K extends keyof Partial>(key: K) => {
    for (const part of parts) {
      const value = part[key];
      if (Array.isArray(value) ? value.length : value) return value;
    }
    return parts[0][key];
  };
  const steam = parts.find((part) => part.link.source === "Steam");
  const igdb = parts.find((part) => part.link.source === "IGDB");
  return {
    name: (first("name") as string) || name || "",
    // IGDB's square crop first; Steam's capsule next; RAWG's art last.
    icon: igdb?.icon ?? steam?.icon ?? (first("icon") as string | null),
    // Steam's header is made for this shape.
    banner: steam?.banner ?? (first("banner") as string | null),
    summary: first("summary") as string | null,
    released: first("released") as string | null,
    developers: first("developers") as string[],
    publishers: first("publishers") as string[],
    genres: first("genres") as string[],
    platforms: first("platforms") as string[],
    // A Metacritic score when anyone has one, else IGDB's.
    rating:
      parts.find((part) => part.rating?.source === "Metacritic")?.rating ??
      (first("rating") as GameInfo["rating"]),
    website: first("website") as string | null,
    links: parts.map((part) => part.link),
  };
}

const ORDER: GameSource[] = ["IGDB", "RAWG", "Steam"];

/** Ignores a database that fails or knows nothing, so the others still show. */
const settle = async <T>(work: () => Promise<T | null>) => {
  try {
    return await work();
  } catch {
    return null;
  }
};

/**
 * Looks the game up everywhere it can. A database's own id (steam, igdb,
 * rawg) is used as given; the others are searched by name, which comes from
 * `name` or else from whichever id was given.
 */
export async function resolveGame(query: GameQuery): Promise<GameInfo | null> {
  const env = process.env;
  const igdbKeys =
    env.IGDB_CLIENT_ID && env.IGDB_CLIENT_SECRET
      ? ([env.IGDB_CLIENT_ID, env.IGDB_CLIENT_SECRET] as const)
      : null;
  const rawgKey = env.RAWG_API_KEY || null;

  const byId = await Promise.all([
    query.igdb && igdbKeys
      ? settle(() => igdbGame({ slug: query.igdb }, ...igdbKeys))
      : null,
    query.rawg && rawgKey ? settle(() => rawgGame(query.rawg!, rawgKey)) : null,
    query.steam ? settle(() => steamGame(query.steam!)) : null,
  ]);
  const name = query.name ?? byId.find((part) => part)?.name;
  if (!name) return null;

  const [igdb, rawg, steam] = await Promise.all([
    byId[0] ??
      (igdbKeys && !query.igdb
        ? settle(() => igdbGame({ name }, ...igdbKeys))
        : null),
    byId[1] ??
      (rawgKey && !query.rawg
        ? settle(async () => {
            const slug = await rawgSearch(name, rawgKey);
            return slug ? rawgGame(slug, rawgKey) : null;
          })
        : null),
    byId[2] ??
      (!query.steam
        ? settle(async () => {
            const id = await steamSearch(name);
            return id ? steamGame(id) : null;
          })
        : null),
  ]);
  const parts = [igdb, rawg, steam].filter((part): part is Partial => !!part);
  parts.sort(
    (a, b) => ORDER.indexOf(a.link.source) - ORDER.indexOf(b.link.source),
  );
  return mergeGame(parts, query.name);
}

const SLUG = /^(\d{1,12}|[a-z0-9][a-z0-9-]{0,119})$/;

/** The query a request names, or a reason it's not one. */
export function parseGameQuery(
  params: URLSearchParams,
): GameQuery | { error: string } {
  const name = params.get("name")?.trim() || undefined;
  const steam = params.get("steam")?.trim() || undefined;
  const igdb = params.get("igdb")?.trim().toLowerCase() || undefined;
  const rawg = params.get("rawg")?.trim().toLowerCase() || undefined;
  if (!name && !steam && !igdb && !rawg)
    return { error: "Name a game, or give its steam, igdb or rawg id." };
  if (name && name.length > 200) return { error: "That name is too long." };
  if (steam && !/^\d{1,12}$/.test(steam))
    return { error: "A Steam id is a number." };
  if ((igdb && !SLUG.test(igdb)) || (rawg && !SLUG.test(rawg)))
    return { error: "IGDB and RAWG ids are numbers or slugs like celeste." };
  return { name, steam, igdb, rawg };
}
