import { nowPlayingSvg, SVG_HEADERS } from "@/app/lib/github-widgets";

export const dynamic = "force-dynamic";

export async function GET() {
  return new Response((await nowPlayingSvg()).svg, { headers: SVG_HEADERS });
}
