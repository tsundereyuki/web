import type { ReactNode } from "react";

/** Named colors for `<color name>`; anything else in `value` is used as a CSS color. */
export const NAMED_COLORS = {
  accent: "var(--site-accent)",
  muted: "var(--text-muted)",
  red: "#f87171",
  orange: "#fb923c",
  yellow: "#facc15",
  green: "#4ade80",
  teal: "#2dd4bf",
  blue: "#60a5fa",
  purple: "#c084fc",
  pink: "#f472b6",
} as const;

type ColorName = keyof typeof NAMED_COLORS;

/** Used by a bare `<color>`. */
export const DEFAULT_COLOR: ColorName = "pink";

const isColorName = (name: string): name is ColorName =>
  Object.hasOwn(NAMED_COLORS, name);

/**
 * Markdown `<color>` tag:
 * `<color>text</color>` uses the default (pink; the site accent is near-white),
 * `<color pink>text</color>` a named color, and
 * `<color value="#ff8800">text</color>` any CSS color.
 */
export default function Color({
  value,
  children,
  ...flags
}: { value?: string; children?: ReactNode } & Record<string, unknown>) {
  const named = Object.keys(flags).find(
    (key) => flags[key] === true && isColorName(key),
  ) as ColorName | undefined;
  const name = value && isColorName(value) ? value : named;
  const color = name
    ? NAMED_COLORS[name]
    : value?.trim() || NAMED_COLORS[DEFAULT_COLOR];
  return (
    <span
      data-color={name ?? (value?.trim() ? "custom" : DEFAULT_COLOR)}
      style={{ color }}
    >
      {children}
    </span>
  );
}
