import { discordCard, single, SVG_HEADERS } from "@/app/lib/github-widgets";

export const dynamic = "force-dynamic";

export async function GET() {
  return new Response(single(await discordCard()), { headers: SVG_HEADERS });
}
