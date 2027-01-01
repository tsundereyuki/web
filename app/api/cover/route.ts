import sharp from "sharp";
import { COVER_WIDTHS } from "@/lib/cms/cover-sizes";
import { isSignedCover } from "@/lib/cms/cover-url";

export const runtime = "nodejs";

const MAX_BYTES = 15 * 1024 * 1024;
const DAY = 24 * 60 * 60;
/**
 * A new cover has a new address, so a made one keeps: a month in browsers, a
 * year on the CDN.
 */
const CACHE = `public, max-age=${30 * DAY}, s-maxage=${365 * DAY}, stale-while-revalidate=${30 * DAY}`;

/**
 * A book or wish's cover, shrunk to WebP and cached. Covers sit on whichever
 * bookshop had them, often full size and barely cached. Only addresses signed
 * by `coverUrl` are fetched. If one can't be fetched or read here, the visitor
 * is sent to the original instead.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const source = params.get("url") ?? "";
  if (!isSignedCover(source, params.get("s") ?? ""))
    return new Response("Invalid signature", { status: 403 });
  const asked = Number(params.get("w") ?? 320);
  const width = COVER_WIDTHS.find((known) => known === asked);
  if (!width) return new Response("Invalid width", { status: 400 });

  try {
    const response = await fetch(source, {
      headers: { Accept: "image/webp,image/*;q=0.8" },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (
      !response.ok ||
      Number(response.headers.get("content-length")) > MAX_BYTES
    ) {
      await response.body?.cancel();
      throw new Error(`Cover responded ${response.status}`);
    }
    const original = await response.arrayBuffer();
    if (original.byteLength > MAX_BYTES) throw new Error("Cover too large");
    const image = await sharp(original)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 78 })
      .toBuffer();
    return new Response(new Uint8Array(image), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": CACHE,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    // Kept briefly, so a shop that was only down is tried again soon.
    return new Response(null, {
      status: 302,
      headers: { Location: source, "Cache-Control": "public, max-age=300" },
    });
  }
}
