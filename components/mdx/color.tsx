import type { ReactNode } from "react";
import { gradientFor, IDENTITIES, type Identity } from "./identities";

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
  /** Claude's brand coral. */
  claude: "#d97757",
} as const;

type ColorName = keyof typeof NAMED_COLORS;

/**
 * Gradient presets for `<color nonbinary>` or `<color preset="nonbinary">`,
 * one for each identity in IDENTITIES: its pride flag colors, minus their black stripes, which would vanish against
 * the dark page.
 */
export const COLOR_PRESETS = Object.fromEntries(
  Object.entries(IDENTITIES).map(([name, { stripes }]) => [
    name,
    gradientFor(stripes),
  ]),
) as Record<Identity, string>;

type PresetName = keyof typeof COLOR_PRESETS;

const isPresetName = (name: string): name is PresetName =>
  Object.hasOwn(COLOR_PRESETS, name);

/** Used by a bare `<color>`. */
export const DEFAULT_COLOR: ColorName = "pink";

const isColorName = (name: string): name is ColorName =>
  Object.hasOwn(NAMED_COLORS, name);

/** Short direction words for gradients; anything else is passed through as CSS. */
const DIRECTIONS: Record<string, string> = {
  right: "to right",
  left: "to left",
  up: "to top",
  top: "to top",
  down: "to bottom",
  bottom: "to bottom",
  "up-right": "to top right",
  "up-left": "to top left",
  "down-right": "to bottom right",
  "down-left": "to bottom left",
};

/** "right", "down-left", "45" (degrees), "45deg", "to bottom right"… */
export function gradientDirection(direction?: string) {
  const value = direction?.trim().toLowerCase() ?? "";
  if (!value) return "to right";
  if (DIRECTIONS[value]) return DIRECTIONS[value];
  if (/^-?\d+(\.\d+)?$/.test(value)) return `${value}deg`;
  return value;
}

/** Splits "pink, blue 40%, rgb(1, 2, 3)" on top-level commas, mapping named colors. */
export function gradientStops(list: string) {
  const stops: string[] = [];
  let depth = 0;
  let current = "";
  for (const character of list) {
    if (character === "(") depth++;
    if (character === ")") depth--;
    if (character === "," && depth === 0) {
      stops.push(current);
      current = "";
    } else current += character;
  }
  stops.push(current);
  return stops
    .map((stop) => stop.trim())
    .filter(Boolean)
    .map((stop) => {
      const [first, ...rest] = stop.split(/\s+/);
      return isColorName(first)
        ? [NAMED_COLORS[first], ...rest].join(" ")
        : stop;
    });
}

const POSITION = /^-?\d*\.?\d+(%|px|em|rem)$/;

/** A stop's color without its position. */
function stopColor(stop: string) {
  const parts = stop.split(/\s+/);
  while (parts.length > 1 && POSITION.test(parts.at(-1)!)) parts.pop();
  return parts.join(" ");
}

/**
 * The animated gradient is a tile twice the text's size holding the colors
 * there and back (A, B, C, B, A), so sliding it by one tile loops seamlessly.
 * Stop positions don't survive the mirroring, so they're dropped.
 */
function loopStops(stops: string[]) {
  const colors = stops.map(stopColor);
  return [...colors, ...colors.slice(0, -1).reverse()];
}

/** Slides the tile along the gradient's own direction (see globals.css). */
function flowStyle(angle: string): Record<string, string> {
  const vertical = angle === "to top" || angle === "to bottom";
  const backward = vertical ? angle === "to top" : angle.includes("left");
  // On a 200% tile, background-position -200% moves it one tile right (or
  // down), and 200% one tile left (or up).
  const shift = backward ? "200%" : "-200%";
  return vertical
    ? {
        backgroundSize: "100% 200%",
        "--color-size": "100% 200%",
        "--color-flow-from": "0 0",
        "--color-flow-to": `0 ${shift}`,
      }
    : {
        backgroundSize: "200% 100%",
        "--color-size": "200% 100%",
        "--color-flow-from": "0 0",
        "--color-flow-to": `${shift} 0`,
      };
}

/**
 * Markdown `<color>` tag:
 * `<color>text</color>` uses the default (pink; the site accent is near-white),
 * `<color pink>text</color>` a named color,
 * `<color value="#ff8800">text</color>` any CSS color, and
 * `<color gradient="pink, blue" direction="right">text</color>` a gradient, and
 * `<color nonbinary>text</color>` (or `preset="nonbinary"`) a preset gradient
 * from COLOR_PRESETS, which takes `direction` and `static` like any other.
 * Gradient stops can be named or CSS colors, with optional positions
 * ("pink, purple 30%, #60a5fa"). `direction` takes right/left/up/down,
 * combinations like down-right, an angle ("45" or "45deg"), or any CSS
 * direction ("to bottom right"); it defaults to right. Gradients flow
 * slowly in their direction; add `static` to keep one still.
 */
export default function Color({
  value,
  preset,
  gradient,
  direction,
  children,
  ...flags
}: {
  value?: string;
  preset?: string;
  gradient?: string;
  direction?: string;
  children?: ReactNode;
} & Record<string, unknown>) {
  const presetName =
    preset && isPresetName(preset)
      ? preset
      : Object.keys(flags).find(
          (key): key is PresetName => flags[key] === true && isPresetName(key),
        );
  // An explicit gradient wins over a preset.
  const list = gradient || (presetName && COLOR_PRESETS[presetName]);
  const stops = list ? gradientStops(list) : [];
  if (stops.length >= 2) {
    const angle = gradientDirection(direction);
    const animated = flags.static !== true;
    const image = `linear-gradient(${angle}, ${(animated ? loopStops(stops) : stops).join(", ")})`;
    // For a tag inside, whose chip is a layer of its own that the gradient
    // doesn't reach, and for its icon, which takes the color at the left end
    // (see globals.css).
    const passedOn: Record<string, string> = {
      "--color-gradient": image,
      "--color-edge": stopColor(stops.at(angle.includes("left") ? -1 : 0)!),
    };
    return (
      <span
        data-color="gradient"
        data-preset={gradient ? undefined : presetName}
        data-animated={animated || undefined}
        style={{
          backgroundImage: image,
          backgroundClip: "text",
          WebkitBackgroundClip: "text",
          color: "transparent",
          WebkitTextFillColor: "transparent",
          // Each wrapped line gets the whole gradient, not a slice of it.
          boxDecorationBreak: "clone",
          WebkitBoxDecorationBreak: "clone",
          ...passedOn,
          ...(animated ? flowStyle(angle) : {}),
        }}
      >
        {children}
      </span>
    );
  }
  const named = Object.keys(flags).find(
    (key) => flags[key] === true && isColorName(key),
  ) as ColorName | undefined;
  const name = value && isColorName(value) ? value : named;
  // A one-color "gradient" is just that color.
  const single = stops[0];
  const color = name
    ? NAMED_COLORS[name]
    : single || value?.trim() || NAMED_COLORS[DEFAULT_COLOR];
  return (
    <span
      data-color={name ?? (single || value?.trim() ? "custom" : DEFAULT_COLOR)}
      style={{ color }}
    >
      {children}
    </span>
  );
}
