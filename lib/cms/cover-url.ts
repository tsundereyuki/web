import { createHmac, timingSafeEqual } from "node:crypto";

/** Signs cover addresses for /api/cover. Server-side only. */

function sign(source: string) {
  const secret = process.env.CMS_API_SECRET;
  return secret
    ? createHmac("sha256", secret).update(`cover:${source}`).digest("base64url")
    : null;
}

/**
 * A cover's address through /api/cover, which shrinks and caches it. The
 * signature keeps that route from fetching addresses the site didn't list.
 */
export function coverUrl(source: string) {
  const signature = sign(source);
  if (!signature) return source;
  return `/api/cover?${new URLSearchParams({ url: source, s: signature })}`;
}

export function isSignedCover(source: string, signature: string) {
  const expected = sign(source);
  if (!expected) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
