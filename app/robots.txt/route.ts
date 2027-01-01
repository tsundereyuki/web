import { robotsTxt } from "../../lib/discovery/agent-discovery";
import { requestOrigin } from "../../lib/discovery/domain";

// A route rather than robots.ts: Next's robots metadata can't carry the
// Content-Signal directive. Its Sitemap line names the domain being visited.
export function GET(request: Request) {
  return new Response(robotsTxt(requestOrigin(request.headers)), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      Vary: "Host, X-Forwarded-Host",
    },
  });
}
