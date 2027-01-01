/**
 * The main frame's visible outline: a rounded box, with a bay cut into it
 * wherever something sits on its edge (the navbar's notch, the corner widgets,
 * the model's status). Those register here; components/layout/frame-line.tsx
 * draws the line along the result.
 */
export type BaySide = "top-left" | "top-right" | "bottom-right" | "bottom";

const bays = new Map<BaySide, HTMLElement>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

export const frameBays = {
  get: (): ReadonlyMap<BaySide, HTMLElement> => bays,
  /** Cuts a bay the size of `element`; returns a function that closes it. */
  add(side: BaySide, element: HTMLElement) {
    bays.set(side, element);
    notify();
    return () => {
      // Its replacement may already have taken the place.
      if (bays.get(side) !== element) return;
      bays.delete(side);
      notify();
    };
  },
  /** A bay started an animation that doesn't change its layout size. */
  moved: notify,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
};

/** In px from the frame's top left corner; `radius` is for all its corners. */
export type Bay = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  radius: number;
};
export type Outline = {
  width: number;
  height: number;
  radius: number;
  bays: Partial<Record<BaySide, Bay>>;
};

type Corner = { x: number; y: number; radius: number };

/** The outline's corners, clockwise from the left end of the top edge. */
function cornersOf({ width, height, radius, bays }: Outline): Corner[] {
  const at = (x: number, y: number, r = radius): Corner => ({
    x,
    y,
    radius: r,
  });
  const topLeft = bays["top-left"];
  const topRight = bays["top-right"];
  const bottomRight = bays["bottom-right"];
  const { bottom } = bays;
  return [
    ...(topLeft
      ? [
          at(0, topLeft.bottom, topLeft.radius),
          at(topLeft.right, topLeft.bottom, topLeft.radius),
          at(topLeft.right, 0, topLeft.radius),
        ]
      : [at(0, 0)]),
    ...(topRight
      ? [
          at(topRight.left, 0, topRight.radius),
          at(topRight.left, topRight.bottom, topRight.radius),
          at(width, topRight.bottom, topRight.radius),
        ]
      : [at(width, 0)]),
    ...(bottomRight
      ? [
          at(width, bottomRight.top, bottomRight.radius),
          at(bottomRight.left, bottomRight.top, bottomRight.radius),
          at(bottomRight.left, height, bottomRight.radius),
        ]
      : [at(width, height)]),
    ...(bottom
      ? [
          at(bottom.right, height, bottom.radius),
          at(bottom.right, bottom.top, bottom.radius),
          at(bottom.left, bottom.top, bottom.radius),
          at(bottom.left, height, bottom.radius),
        ]
      : []),
    at(0, height),
  ];
}

/** The outline as an SVG path, moved `inset` px into the frame. */
export function outlinePath(outline: Outline, inset = 0) {
  const corners = cornersOf(outline);
  const round = (value: number) => Math.round(value * 100) / 100;
  const parts = corners.map((corner, index) => {
    const before = corners.at(index - 1)!;
    const after = corners[(index + 1) % corners.length];
    // Every edge is straight across or down, so its direction is a sign.
    const inX = Math.sign(corner.x - before.x);
    const inY = Math.sign(corner.y - before.y);
    const outX = Math.sign(after.x - corner.x);
    const outY = Math.sign(after.y - corner.y);
    // Going clockwise, a right turn is a corner of the frame, a left turn one
    // of a bay, which the inset goes around the outside of.
    const right = inX * outY - inY * outX > 0;
    const radius = Math.max(0, corner.radius + (right ? -inset : inset));
    const x = corner.x - (inY + outY) * inset;
    const y = corner.y + (inX + outX) * inset;
    const start = `${round(x - inX * radius)} ${round(y - inY * radius)}`;
    const end = `${round(x + outX * radius)} ${round(y + outY * radius)}`;
    const size = round(radius);
    return `${index ? "L" : "M"}${start}A${size} ${size} 0 0 ${right ? 1 : 0} ${end}`;
  });
  return `${parts.join("")}Z`;
}
