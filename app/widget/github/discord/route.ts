import { discordBlock, single, SVG_HEADERS } from "@/app/lib/github-widgets";

export const dynamic = "force-dynamic";

export async function GET() {
  return new Response(single(await discordBlock()), { headers: SVG_HEADERS });
}
