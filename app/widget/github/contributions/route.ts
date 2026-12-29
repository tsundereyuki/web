import {
  contributionsCard,
  single,
  SVG_HEADERS,
} from "@/lib/github/github-widgets";

export async function GET() {
  return new Response(single(await contributionsCard()), {
    headers: SVG_HEADERS,
  });
}
