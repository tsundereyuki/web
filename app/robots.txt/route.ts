import { robotsTxt } from "../lib/agent-discovery";

// A route rather than robots.ts: Next's robots metadata can't carry the
// Content-Signal directive.
export function GET() {
  return new Response(robotsTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
