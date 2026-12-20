import { loadStacks, stacksSvg, SVG_HEADERS } from "@/app/lib/github-widgets";

export async function GET(request: Request) {
  const limit = Number(new URL(request.url).searchParams.get("limit"));
  const stacks = await loadStacks().catch(() => []);
  return new Response(
    stacksSvg(
      stacks,
      Number.isInteger(limit) && limit > 0 ? Math.min(limit, 16) : 8,
    ),
    { headers: SVG_HEADERS },
  );
}
