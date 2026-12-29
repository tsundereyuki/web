/**
 * Stacking the unit's chibis (unit-chibis.tsx): who stands on whose head.
 * Anyone not standing on somebody is on a surface of the page
 * (chibi-perch.ts), or at their own place.
 */

/** Each stacked chibi's id, and the id of the one it stands on. */
export type Stack = Readonly<Record<string, string>>;
export type Box = {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Where its feet are, as a share of the width: long hair can hang to one
      side. In the middle by default. */
  feet?: number;
  /** The share of the height that's a hat, a bow or ears above the head. */
  hat?: number;
};

/** How far feet sink into the hair below, as a share of the lower chibi. */
const SINK = 0.06;
/** How far above a head feet still land on it, in px. */
const REACH = 24;
/** How far past a surface's ends a drop still lands on it, in px. */
const OVERHANG = 14;
/** How far off-centre a drop still counts, as a share of the lower chibi. */
const ASIDE = 0.6;

/** The chibi and everyone standing on it, from the bottom up. */
export function tower(stack: Stack, id: string): string[] {
  const ids = [id];
  for (;;) {
    const above = Object.keys(stack).find(
      (other) => stack[other] === ids.at(-1) && !ids.includes(other),
    );
    if (!above) return ids;
    ids.push(above);
  }
}

/** Where a chibi stands on another's head: body over body, in front of a hat. */
export function onHead(below: Box, above: Omit<Box, "x" | "y">) {
  const { feet = 0.5, hat = 0 } = below;
  return {
    x: below.x + below.width * feet - above.width * (above.feet ?? 0.5),
    y: below.y + below.height * (hat + SINK) - above.height,
  };
}

/**
 * Where a dropped chibi ends up, along with everyone on it: on top of the
 * tower it was dropped on, else on the surface nearest its feet (an index into
 * `surfaces`), else, with neither in reach, back at its own place. That is on
 * its unit's tower if `rest`, how everyone stands to begin with, has it there.
 */
export function drop(
  stack: Stack,
  id: string,
  boxes: Readonly<Record<string, Box>>,
  surfaces: readonly Box[] = [],
  rest: Stack = {},
): { stack: Stack; surface: number | null } {
  const next: Record<string, string> = { ...stack };
  delete next[id];
  const carried = tower(next, id);
  const { x, y, width, height } = boxes[id];
  const centre = x + width / 2;
  const feet = y + height;
  /** How far the feet are from standing on it; Infinity when out of reach. */
  const distance = (box: Box, aside: number, allowed: number) =>
    aside > allowed || feet < box.y - REACH || y > box.y + box.height
      ? Infinity
      : Math.hypot(aside, box.y - feet);

  let closest = Infinity;
  let below = "";
  for (const [other, box] of Object.entries(boxes)) {
    if (carried.includes(other)) continue;
    const aside = Math.abs(box.x + box.width / 2 - centre);
    const away = distance(box, aside, box.width * ASIDE);
    if (away < closest) {
      closest = away;
      below = other;
    }
  }
  if (below) {
    next[id] = tower(next, below).at(-1)!;
    return { stack: next, surface: null };
  }

  let surface: number | null = null;
  surfaces.forEach((box, index) => {
    const aside = Math.max(0, box.x - centre, centre - box.x - box.width);
    const away = distance(box, aside, OVERHANG);
    if (away < closest) {
      closest = away;
      surface = index;
    }
  });
  if (surface === null && rest[id]) {
    let base = id;
    while (rest[base]) base = rest[base];
    // Unless its tower's base is standing on it.
    if (!carried.includes(base)) next[id] = tower(next, base).at(-1)!;
  }
  return { stack: next, surface };
}
