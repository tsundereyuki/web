/**
 * The site's still backgrounds, in public/bg (WebP). Shown in the frame when
 * no music video is playing (frame-video-background.tsx). Add a file there
 * and its number here to include it.
 */
export const BACKGROUNDS = Array.from(
  { length: 14 },
  (_, i) => `/bg/${i + 1}.webp`,
);

/** A random background, never `previous` when there's another to pick. */
export function randomBackground(previous = "", random = Math.random) {
  const choices = BACKGROUNDS.filter((src) => src !== previous);
  const pool = choices.length ? choices : BACKGROUNDS;
  return pool[Math.floor(random() * pool.length)];
}

/** Each background's sizes (public/bg/sm, bg/md and bg), for <img srcset>. */
export const BACKGROUND_WIDTHS = [
  ["/bg/sm/", 900],
  ["/bg/md/", 1280],
  ["/bg/", 1920],
] as const;

export function backgroundSrcSet(src: string): string {
  return BACKGROUND_WIDTHS.map(
    ([folder, width]) => `${src.replace("/bg/", folder)} ${width}w`,
  ).join(", ");
}
