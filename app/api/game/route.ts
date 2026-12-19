import { parseGameQuery, resolveGame, type GameInfo } from "@/app/lib/games";

const DAY_MS = 86_400_000;
const MISS_MS = 600_000;
const MAX_ENTRIES = 500;

/**
 * Answers kept for a day per server instance: IGDB's POST requests skip
 * fetch's data cache, and a page full of <Game> tags asks again on each visit.
 */
const answers = new Map<string, { game: GameInfo | null; at: number }>();

function remember(key: string, game: GameInfo | null) {
  if (answers.size >= MAX_ENTRIES)
    answers.delete(answers.keys().next().value as string);
  answers.set(key, { game, at: Date.now() });
}

/**
 * GET /api/game?name=Celeste (or &steam=504230, &igdb=celeste, &rawg=celeste):
 * one game's info, merged from IGDB, RAWG and Steam, for the <Game> tag.
 */
export async function GET(request: Request) {
  const query = parseGameQuery(new URL(request.url).searchParams);
  if ("error" in query)
    return Response.json(query, {
      status: 400,
      headers: { "Cache-Control": "no-store" },
    });
  const key = JSON.stringify([
    query.name?.toLowerCase(),
    query.steam,
    query.igdb,
    query.rawg,
  ]);
  const saved = answers.get(key);
  let game: GameInfo | null;
  // A miss is kept briefly, in case the game is added or a typo fixed.
  const fresh =
    saved && Date.now() - saved.at < (saved.game ? DAY_MS : MISS_MS);
  if (saved && fresh) game = saved.game;
  else {
    game = await resolveGame(query);
    remember(key, game);
  }
  if (!game)
    return Response.json(
      { error: "No game database knows that game." },
      // Try again sooner: it may be a typo fixed in the next deploy.
      { status: 404, headers: { "Cache-Control": "public, s-maxage=600" } },
    );
  return Response.json(game, {
    headers: {
      "Cache-Control":
        "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
