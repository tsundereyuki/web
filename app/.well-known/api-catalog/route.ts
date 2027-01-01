import { apiCatalog } from "../../../lib/discovery/agent-discovery";

const headers = {
  "Content-Type":
    'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
  "Cache-Control": "public, max-age=3600",
  Link: '</.well-known/api-catalog>; rel="api-catalog"',
};

/** RFC 9727 API catalog, linked from the homepage's Link header. */
export function GET() {
  return new Response(JSON.stringify(apiCatalog()), { headers });
}

export function HEAD() {
  return new Response(null, { headers });
}
