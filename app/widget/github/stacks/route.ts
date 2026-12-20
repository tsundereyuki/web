import {
  loadStacks,
  single,
  stacksBlock,
  SVG_HEADERS,
} from "@/app/lib/github-widgets";

export async function GET(request: Request) {
  const limit = Number(new URL(request.url).searchParams.get("limit"));
  const stacks = await loadStacks().catch(() => []);
  const block = await stacksBlock(
    stacks,
    Number.isInteger(limit) && limit > 0 ? Math.min(limit, 16) : 8,
    600,
  );
  return new Response(single(block), { headers: SVG_HEADERS });
}
