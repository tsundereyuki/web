import { single, spotifyBlock, SVG_HEADERS } from "@/app/lib/github-widgets";

export const dynamic = "force-dynamic";

export async function GET() {
  return new Response(single(await spotifyBlock()), { headers: SVG_HEADERS });
}
