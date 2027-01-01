import { AGENT_SEARCH_ENDPOINT } from "../../../lib/discovery/agent-discovery";
import { searchResultsMarkdown } from "../../../lib/docs/search-markdown";
import { searchSite } from "../../../lib/docs/site-search";

const MAX_QUERY_LENGTH = 200;

/**
 * Search for Agents: `GET /.well-known/search?q={query}` answers with the
 * matching site pages and docs as Markdown, so agents needn't crawl.
 */
export async function GET(request: Request) {
  const query = (new URL(request.url).searchParams.get("q") ?? "").trim();
  const headers = {
    "Content-Type": "text/markdown; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
  };
  if (!query || query.length > MAX_QUERY_LENGTH)
    return new Response(
      `# Search\n\nAdd a query of up to ${MAX_QUERY_LENGTH} characters: ${AGENT_SEARCH_ENDPOINT}\n`,
      { status: 400, headers },
    );
  try {
    const results = await searchSite(query);
    return new Response(searchResultsMarkdown(query, results), {
      headers: { ...headers, "Cache-Control": "public, max-age=300" },
    });
  } catch {
    return new Response("# Search unavailable\n\nTry again shortly.\n", {
      status: 503,
      headers: { ...headers, "Retry-After": "30" },
    });
  }
}
