/**
 * Picks the site's accent colours from a song's cover art: a light colour for
 * the now-playing title and artist, and a dark tint of it for the area outside
 * the frame. Covers that are almost grey give no colour (the defaults stay).
 */

export const DEFAULT_SONG_ACCENT = "#ededed";
export const DEFAULT_SONG_BACKGROUND = "#000000";

export type SongColors = { accent: string; background: string };

type Hsl = [h: number, s: number, l: number];

export function rgbToHsl(r: number, g: number, b: number): Hsl {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h =
    max === r
      ? ((g - b) / d + (g < b ? 6 : 0)) * 60
      : max === g
        ? ((b - r) / d + 2) * 60
        : ((r - g) / d + 4) * 60;
  return [h, s, l];
}

export function hslToHex(h: number, s: number, l: number): string {
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    const value = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

/**
 * The cover's most prominent colourful hue, from RGBA pixel data. Pixels are
 * grouped by hue and weighted by how colourful they are, so a small bright
 * area can win over a large dull one, but black, white and grey never do.
 */
export function pickSongColors(pixels: ArrayLike<number>): SongColors | null {
  const bins = Array.from({ length: 24 }, () => ({ weight: 0, h: 0, s: 0 }));
  let total = 0;
  let colourful = 0;
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    const [h, s, l] = rgbToHsl(pixels[i], pixels[i + 1], pixels[i + 2]);
    total++;
    if (l < 0.12 || l > 0.92 || s < 0.2) continue;
    // Chroma: how far from grey the pixel really is.
    const weight = s * (1 - Math.abs(2 * l - 1));
    colourful += weight;
    const bin = bins[Math.floor(h / 15) % 24];
    bin.weight += weight;
    bin.h += h * weight;
    bin.s += s * weight;
  }
  // Mostly grey, black or white: keep the default colours.
  if (!total || colourful / total < 0.04) return null;
  let best = 0;
  for (let i = 0; i < bins.length; i++) {
    // Neighbouring bins count a little, so a hue split across two still wins.
    const score = (i: number) =>
      bins[i].weight +
      0.5 * (bins[(i + 23) % 24].weight + bins[(i + 1) % 24].weight);
    if (score(i) > score(best)) best = i;
  }
  const bin = bins[best];
  const h = bin.h / bin.weight;
  const s = bin.s / bin.weight;
  return {
    // Light enough to read on the dark frame.
    accent: hslToHex(h, Math.min(0.85, Math.max(0.5, s)), 0.74),
    // A deep tint, close to the default near-black.
    background: hslToHex(h, Math.min(0.45, s * 0.6), 0.09),
  };
}

/** Loads the cover (Spotify allows cross-origin reads) and picks its colours. */
export function songColorsFromImage(
  src: string,
  signal: AbortSignal,
): Promise<SongColors | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    signal.addEventListener("abort", () => resolve(null), { once: true });
    image.onerror = () => resolve(null);
    image.onload = () => {
      if (signal.aborted) return;
      try {
        const size = 32;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) return resolve(null);
        context.drawImage(image, 0, 0, size, size);
        resolve(pickSongColors(context.getImageData(0, 0, size, size).data));
      } catch {
        // A cover served without CORS taints the canvas.
        resolve(null);
      }
    };
    image.src = src;
  });
}
