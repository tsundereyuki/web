/** The widths /api/cover makes, in pixels. */
export const COVER_WIDTHS = [160, 320, 480, 640] as const;

/** The `srcSet` for a cover from `coverUrl`; none for one not going through it. */
export function coverSrcSet(image: string) {
  return image.startsWith("/api/cover?")
    ? COVER_WIDTHS.map((width) => `${image}&w=${width} ${width}w`).join(", ")
    : undefined;
}
