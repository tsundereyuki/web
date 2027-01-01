import type { Box } from "./chibi-stack";

/**
 * The surfaces of the page a chibi (unit-chibis.tsx) can stand on: the frame's
 * bottom edge, the navbar, the Live2D character's head (live2d-mascot.tsx) and
 * anything clickable. All boxes are relative to
 * the chibis' layer, which covers the frame.
 */

/**
 * What a chibi stands on, and how far along it (0 to 1) its middle is; without
 * that, it's straight above its own place.
 */
export type Perch = { on: Element | "floor" | "navbar"; at?: number };

const PERCHES =
  "[data-chibi-perch], a[href], button, summary, [role='button'], [role='tab'], [role='switch']";
/** Closer to the frame's top than this, a chibi would be mostly cut off. */
const HEADROOM = 40;

const navbar = () => document.querySelector("[data-snow-ledge]");

function boxIn(layer: Element, element: Element): Box {
  const origin = layer.getBoundingClientRect();
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x: x - origin.x, y: y - origin.y, width, height };
}

/** Every surface showing now, for a drop with its middle at `centre`. */
export function surfacesIn(
  layer: HTMLElement,
  centre: number,
): { on: Perch["on"]; box: Box }[] {
  const { offsetWidth: width, offsetHeight: floor } = layer;
  const surfaces: { on: Perch["on"]; box: Box }[] = [];
  const bar = navbar();
  const notch = bar && boxIn(layer, bar);
  if (bar && notch) surfaces.push({ on: "navbar", box: notch });
  // Where the navbar is, it stands in front of the floor.
  if (!notch || centre < notch.x || centre > notch.x + notch.width)
    surfaces.push({ on: "floor", box: { x: 0, y: floor, width, height: 0 } });
  for (const element of document.querySelectorAll(PERCHES)) {
    if (bar?.contains(element) || layer.contains(element)) continue;
    const box = boxIn(layer, element);
    if (box.width < 12 || box.height < 8) continue;
    if (box.y < HEADROOM || box.y >= floor) continue;
    // Older Safari has no checkVisibility.
    if (
      element.checkVisibility?.({
        opacityProperty: true,
        visibilityProperty: true,
      }) === false
    )
      continue;
    surfaces.push({ on: element, box });
  }
  return surfaces;
}

/**
 * Where a chibi of this size stands on its perch now, or null once that is
 * gone from the page.
 */
export function perchSpot(
  layer: HTMLElement,
  { on, at }: Perch,
  home: Box,
): Box | null {
  const { width, height } = home;
  const span = layer.offsetWidth;
  const beside = (start: number, length: number) =>
    at === undefined
      ? home.x
      : clamp(start + at * length - width / 2, 0, span - width);
  if (on === "floor") {
    let x = beside(0, span);
    // Step aside for the navbar, which widens as its names open.
    const bar = navbar();
    if (bar) {
      const notch = boxIn(layer, bar);
      if (x + width > notch.x && x < notch.x + notch.width)
        x =
          x + width / 2 < notch.x + notch.width / 2
            ? notch.x - width
            : notch.x + notch.width;
    }
    return { x, y: layer.offsetHeight - height, width, height };
  }
  const element = on === "navbar" ? navbar() : on;
  if (!element?.isConnected) return null;
  const box = boxIn(layer, element);
  if (!box.width) return null;
  return {
    x: beside(box.x, box.width),
    y: box.y - height,
    width,
    height,
  };
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
/** How far along a surface a point is, from 0 to 1. */
export const along = (box: Box, x: number) =>
  clamp((x - box.x) / box.width, 0, 1);
