import {
  loadStacks,
  single,
  stacksCard,
  SVG_HEADERS,
} from "@/lib/github/github-widgets";

export async function GET(request: Request) {
  const limit = Number(new URL(request.url).searchParams.get("limit"));
  const stacks = await loadStacks().catch(() => []);
  const block = await stacksCard(
    stacks,
    Number.isInteger(limit) && limit > 0 ? Math.min(limit, 16) : 8,
    600,
  );
  return new Response(single(block), { headers: SVG_HEADERS });
}
