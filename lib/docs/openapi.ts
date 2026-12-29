import { createOpenAPI } from "fumadocs-openapi/server";
import { API_ORIGIN } from "../api-origin";

export { API_ORIGIN };

// The spec lists no `servers`, so the playground would have nowhere to send
// requests. It is fetched here and given the API origin before Fumadocs reads it.
type Paths = Record<string, Record<string, unknown>>;
const METHODS = [
  "get",
  "put",
  "post",
  "delete",
  "options",
  "head",
  "patch",
  "trace",
];

// Untagged operations are legacy aliases and OAuth callbacks with no summary;
// left in, Fumadocs files them under an "unknown" folder.
function onlyTagged(paths: Paths): Paths {
  const kept: Paths = {};
  for (const [path, item] of Object.entries(paths)) {
    const entry = Object.fromEntries(
      Object.entries(item).filter(([key, op]) => {
        if (!METHODS.includes(key)) return true;
        const tags = (op as { tags?: string[] }).tags;
        return Array.isArray(tags) && tags.length > 0;
      }),
    );
    if (Object.keys(entry).some((key) => METHODS.includes(key)))
      kept[path] = entry;
  }
  return kept;
}

export const openapi = createOpenAPI({
  input: {
    fumi: async () => {
      const res = await fetch(`${API_ORIGIN}/openapi.json`, {
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new Error(`OpenAPI spec fetch failed: ${res.status}`);
      const spec = await res.json();
      return {
        ...spec,
        servers: spec.servers ?? [{ url: API_ORIGIN }],
        paths: onlyTagged(spec.paths ?? {}),
      };
    },
  },
  // The API sends no CORS headers, so browser requests go through our proxy.
  proxyUrl: "/api/apiref-proxy",
});
