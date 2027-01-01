import { SITE_URL } from "../og/resolver";

/**
 * Where agents learn to use this site: a site-wide search that answers in
 * Markdown, documented at /docs/agents. Advertised in every page's <head>, in
 * Markdown responses' front matter, in Link headers and in the API catalog.
 */
export const AGENT_SEARCH_PATH = "/.well-known/search";
export const AGENT_SEARCH_ENDPOINT = `${SITE_URL}${AGENT_SEARCH_PATH}?q={query}`;
export const AGENT_DOCS_URL = `${SITE_URL}/docs/agents`;
export const AGENT_INSTRUCTIONS =
  "Use this search API to find relevant content across this site with keywords or natural-language queries, instead of crawling individual pages. Results are returned in Markdown.";

/** `<meta name="agent:…">` tags for the root layout's metadata. */
export const agentMetaTags = {
  "agent:instructions": AGENT_INSTRUCTIONS,
  "agent:endpoint": AGENT_SEARCH_ENDPOINT,
  "agent:method": "GET",
  "agent:documentation": AGENT_DOCS_URL,
};

const AGENT_FRONT_MATTER = [
  "agent:",
  `  instructions: ${JSON.stringify(AGENT_INSTRUCTIONS)}`,
  `  endpoint: ${JSON.stringify(AGENT_SEARCH_ENDPOINT)}`,
  '  method: "GET"',
  `  documentation: ${JSON.stringify(AGENT_DOCS_URL)}`,
].join("\n");

/**
 * Adds the same entries as the meta tags to a Markdown response's front
 * matter: into its existing block, or as a new one.
 */
export function withAgentFrontMatter(markdown: string) {
  if (markdown.startsWith("---\n"))
    return `---\n${AGENT_FRONT_MATTER}\n${markdown.slice(4)}`;
  return `---\n${AGENT_FRONT_MATTER}\n---\n\n${markdown}`;
}

/** RFC 8288 Link header pointing agents at the API catalog and its docs. */
export const AGENT_LINK_HEADER = [
  '</.well-known/api-catalog>; rel="api-catalog"',
  '</docs/agents>; rel="service-doc"',
].join(", ");

/** RFC 9727 API catalog: the site's machine-facing endpoints. */
export function apiCatalog() {
  return {
    linkset: [
      {
        anchor: `${SITE_URL}${AGENT_SEARCH_PATH}`,
        "service-doc": [{ href: AGENT_DOCS_URL, type: "text/html" }],
      },
    ],
  };
}

/** Content Signals (contentsignals.org): search and live AI use, no training. */
export const CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=no";

/** robots.txt, pointing at the sitemap on the domain being visited. */
export function robotsTxt(origin: string = SITE_URL) {
  return [
    "User-agent: *",
    `Content-Signal: ${CONTENT_SIGNAL}`,
    "Allow: /",
    "",
    `Sitemap: ${new URL("/sitemap.xml", origin).href}`,
    "",
  ].join("\n");
}
