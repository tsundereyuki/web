import type { CSSProperties } from "react";

const COLOR =
  /#[\da-f]{3,8}\b|(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|color)\([^()]*(?:\([^()]*\)[^()]*)*\)|\b[a-z]+\b/gi;

const isColor = (value: string) =>
  typeof CSS !== "undefined" && CSS.supports("color", value);

/** The colors in a gradient like `linear-gradient(to right, pink, #fff 40%)`. */
export function colorsIn(gradient: string) {
  const inner = gradient.replace(/^[\w-]+-gradient\(/, "").replace(/\)$/, "");
  const colors = (inner.match(COLOR) ?? []).filter(
    (token) =>
      !/^(to|left|right|top|bottom|deg|transparent)$/i.test(token) &&
      isColor(token),
  );
  // An animated <color> repeats its stops there and back; keep one pass.
  const half =
    colors.length > 2 && colors.length % 2 === 1
      ? (colors.length + 1) / 2
      : colors.length;
  const pass = colors.slice(0, half);
  return pass.join() === colors.slice(-half).reverse().join() ? pass : colors;
}

/**
 * The colors of what opened a dialog: the `<color>` inside its button or
 * around it (a gradient's stops, or a single color), else `fallback` (the
 * thing's own colors, like a country's flag), else the button's text color.
 */
export function colorsAround(
  trigger: HTMLElement | null,
  fallback: readonly string[] = [],
): string[] {
  if (!trigger) return [...fallback];
  const span =
    trigger.querySelector<HTMLElement>("[data-color]") ??
    trigger.closest<HTMLElement>("[data-color]");
  if (span?.style.backgroundImage) {
    const colors = colorsIn(span.style.backgroundImage);
    if (colors.length) return colors;
  }
  if (!span && fallback.length) return [...fallback];
  const color = getComputedStyle(span ?? trigger).color;
  return color && !/rgba\(0, 0, 0, 0\)|transparent/.test(color) ? [color] : [];
}

/**
 * Style for `.animatedBorder` (see dialog-border.module.css): a ring that
 * turns through `colors`. One color pulses against a fainter copy of itself.
 */
export function borderStyle(colors: readonly string[]): CSSProperties {
  const list = colors.length
    ? colors.length === 1
      ? [colors[0], `color-mix(in oklab, ${colors[0]} 20%, transparent)`]
      : [...colors]
    : [
        "var(--site-accent)",
        "color-mix(in oklab, var(--site-accent) 20%, transparent)",
      ];
  // Back to the first color, so the turn has no seam.
  return { "--border-colors": [...list, list[0]].join(", ") } as CSSProperties;
}
