import { allWidgetsSvg, SVG_HEADERS } from "@/lib/github/github-widgets";

export const dynamic = "force-dynamic";

/** Discord profile, now playing and most used stacks in one SVG for a README. */
export async function GET() {
  return new Response(await allWidgetsSvg(), { headers: SVG_HEADERS });
}
