import sharp from "sharp";
import { modelFile } from "@/lib/cms";

export const runtime = "nodejs";
// The .moc3 is 26 MB, which takes a while on a slow connection.
export const maxDuration = 300;

/** The files the viewer loads. Nothing else in the private store is served. */
const FILES =
  /^fuyuka(\.model3\.json|\.physics3\.json|\.moc3|\.4096\/texture_\d{2}\.png)$/;
/** The 4096px originals are 31 MB together and take 470 MB once decoded. */
const TEXTURE_SIZE = 2048;
const DAY = 24 * 60 * 60;
const HEADERS = {
  // Names stay the same when the model is edited, so this isn't kept for long.
  "Cache-Control": `public, max-age=${DAY}, s-maxage=${DAY}, stale-while-revalidate=${7 * DAY}`,
  "X-Content-Type-Options": "nosniff",
};

/**
 * The Live2D model's files. They're kept behind the CMS's key, which can't go
 * to the browser. Textures are shrunk to WebP; the rest is passed through.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const path = (await params).path.join("/");
  if (!FILES.test(path)) return failed("Not found", 404);

  try {
    const response = await modelFile(path);
    if (!response.ok || !response.body) {
      await response.body?.cancel();
      return response.status === 404
        ? failed("Not found", 404)
        : failed("Model unavailable", 502);
    }
    if (path.endsWith(".png")) {
      const image = await sharp(await response.arrayBuffer())
        .resize(TEXTURE_SIZE, TEXTURE_SIZE, {
          fit: "inside",
          withoutEnlargement: true,
          // The default kernel overshoots at soft edges, which drew a pale
          // ring around the mouth where its skin patch meets the face.
          kernel: "linear",
        })
        .webp({ quality: 90, alphaQuality: 100 })
        .toBuffer();
      return new Response(new Uint8Array(image), {
        headers: { ...HEADERS, "Content-Type": "image/webp" },
      });
    }
    return new Response(response.body, {
      headers: {
        ...HEADERS,
        "Content-Type": path.endsWith(".json")
          ? "application/json"
          : "application/octet-stream",
      },
    });
  } catch (error) {
    console.error("Live2D model file failed:", error);
    return failed("Model unavailable", 502);
  }
}

function failed(message: string, status: number) {
  return new Response(message, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
