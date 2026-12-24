/**
 * The settled snow of winter mode: one continuous drift over the frame's
 * bottom edge and the navbar's notch, simulated as a row of columns. All
 * lengths are in px, and y grows downwards as on a canvas.
 */

/** The width of a column. */
export const CELL = 2;
/** How deep the snow gets on level ground. */
const DEPTH = 16;
/** How far out the snow banked against the notch's sides reaches. */
const BANK_WIDTH = 42;
/** The steepest a bank is shaped, unless the notch is too tall for it. */
const BANK_SLOPE = 1.1;

/** How many columns ahead ploughed snow is pushed onto. */
const PUSH_CELLS = 14;

/** What the snow lies on, relative to the frame. */
export type Ground = {
  width: number;
  height: number;
  /** The radius of the frame's bottom corners. */
  corner: number;
  notch: { left: number; right: number; top: number; radius: number } | null;
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
/** How far a quarter circle has risen at `distance` from its start. */
const arc = (distance: number, radius: number) =>
  distance >= radius
    ? radius
    : Math.sqrt(radius * radius - (radius - Math.max(0, distance)) ** 2);

/** The y of the bare ground at x: the frame's floor, or the notch's outline. */
export function groundAt({ width, height, corner, notch }: Ground, x: number) {
  if (notch && x >= notch.left && x <= notch.right)
    return (
      notch.top +
      notch.radius -
      arc(Math.min(x - notch.left, notch.right - x), notch.radius)
    );
  const edge = Math.min(x, width - x);
  let y = height - corner + arc(edge, corner);
  // The floor curves up into the notch at its foot.
  if (notch) {
    const { left, right, radius } = notch;
    const distance = x < left ? left - x : x - right;
    y = Math.min(y, height - radius + arc(distance, radius));
  }
  return y;
}

export class Snowdrift {
  /** The y of the ground under each column. */
  ground = new Float32Array(0);
  /** How deep the snow on each column is. */
  depth = new Float32Array(0);
  /** How deep it gets when nothing disturbs it. */
  full = new Float32Array(0);
  /** The steepest the surface can be before snow slides down it. */
  private slide = BANK_SLOPE;
  private shape = "";

  /** Moves the ground, as when the notch grows, taking the snow along. */
  setGround(ground: Ground) {
    const { width, height, corner, notch } = ground;
    const shape = [width, height, corner, ...Object.values(notch ?? {})].join();
    if (shape === this.shape) return;
    this.shape = shape;
    const count = Math.max(2, Math.ceil(width / CELL) + 1);
    const previous = this.ground;
    const kept = count === this.depth.length;
    const y = Float32Array.from({ length: count }, (_, i) =>
      groundAt(ground, Math.min(i * CELL, width)),
    );
    const slope = notch
      ? Math.max(BANK_SLOPE, (height - notch.top) / BANK_WIDTH)
      : BANK_SLOPE;
    this.slide = slope * 1.4;
    this.ground = y;
    this.full = this.settledDepth(slope);
    if (!kept) {
      const old = this.depth;
      this.depth = Float32Array.from({ length: count }, (_, i) =>
        old.length
          ? Math.min(
              old[Math.round((i / (count - 1)) * (old.length - 1))],
              this.full[i],
            )
          : 0,
      );
      return;
    }
    for (let i = 0; i < count; i++) {
      // Ground rising into a bank takes the bank's place; under level snow it
      // lifts it.
      const rise = previous[i] - y[i];
      if (rise > 0)
        this.depth[i] = Math.max(
          this.depth[i] - rise,
          Math.min(this.depth[i], this.full[i]),
        );
    }
  }

  /**
   * The depth of undisturbed snow: gently uneven on level ground, and banked
   * up against the notch so the snow above and below it is one piece.
   */
  private settledDepth(slope: number) {
    const { ground } = this;
    const count = ground.length;
    // The lowest surface over the ground that is nowhere steeper than slope.
    let surface = Float32Array.from(ground);
    for (let i = 1; i < count; i++)
      surface[i] = Math.min(surface[i], surface[i - 1] + slope * CELL);
    for (let i = count - 2; i >= 0; i--)
      surface[i] = Math.min(surface[i], surface[i + 1] + slope * CELL);
    // Round off its bends.
    for (let pass = 0; pass < 3; pass++) {
      const from = surface;
      surface = from.map((_, i) => {
        let sum = 0;
        for (let k = -4; k <= 4; k++) sum += from[clamp(i + k, 0, count - 1)];
        return sum / 9;
      });
    }
    return surface.map((y, i) => {
      const x = i * CELL;
      const level =
        DEPTH *
        (0.86 + 0.1 * Math.sin(x / 47 + 1.3) + 0.08 * Math.sin(x / 21 + 3));
      return Math.max(ground[i] - y + level, DEPTH * 0.55);
    });
  }

  /** Covers the ground in settled snow at once. */
  fill() {
    this.depth = Float32Array.from(this.full);
  }

  private column(x: number) {
    return clamp(Math.round(x / CELL), 0, this.depth.length - 1);
  }
  depthAt(x: number) {
    return this.depth[this.column(x)];
  }
  /** The y of the snow's surface, or of the ground where there is none. */
  surfaceAt(x: number) {
    const i = this.column(x);
    return this.ground[i] - this.depth[i];
  }

  /** Lands an amount of snow (an area, in px²) at x, as a small mound. */
  add(x: number, area: number) {
    const centre = this.column(x);
    [0.1, 0.23, 0.34, 0.23, 0.1].forEach((share, k) => {
      const i = centre + k - 2;
      if (i < 0 || i >= this.depth.length) return;
      this.depth[i] = Math.max(
        this.depth[i],
        Math.min(this.depth[i] + (area * share) / CELL, this.full[i] + 5),
      );
    });
  }

  /** Removes the snow at x. */
  clear(x: number) {
    this.depth[this.column(x)] = 0;
  }

  /**
   * Ploughs the snow off a column, keeping a share of it. Some is pushed onto
   * the columns ahead. Returns how deep it was.
   */
  plough(i: number, direction: number, keep: number) {
    const depth = this.depth[i] ?? 0;
    if (!depth) return 0;
    this.depth[i] = depth * keep;
    const pushed = depth * (1 - keep) * 0.42;
    for (let k = 1; k <= PUSH_CELLS; k++) {
      const ahead = i + direction * k;
      // Most of it lands midway, so it heaps up into a rounded bulge.
      if (ahead >= 0 && ahead < this.depth.length)
        this.depth[ahead] +=
          (pushed * (1 - Math.cos((2 * Math.PI * k) / (PUSH_CELLS + 1)))) /
          (PUSH_CELLS + 1);
    }
    return depth;
  }

  /** Lets fine snow gather, and snow that is too steep slide down. */
  step(seconds: number) {
    const { depth, full, ground } = this;
    for (let i = 0; i < depth.length; i++) {
      const missing = full[i] - depth[i];
      depth[i] +=
        missing > 0
          ? Math.min(missing, (0.8 + missing * 0.1) * seconds)
          : // Mounds pack down slowly.
            missing * Math.min(1, 0.5 * seconds);
    }
    const steepest = this.slide * CELL;
    for (let pass = 0; pass < 8; pass++) {
      // Alternate directions, so slides don't favour one side.
      for (let n = 0; n < depth.length - 1; n++) {
        const i = pass % 2 ? depth.length - 2 - n : n;
        // Positive when the left column stands higher.
        const drop = ground[i + 1] - depth[i + 1] - (ground[i] - depth[i]);
        const over = Math.abs(drop) - steepest;
        let flow = 0;
        if (over > 0) flow = Math.sign(drop) * over * 0.3;
        // Mounds and hollows even out little by little.
        else
          flow =
            (depth[i] - full[i] - depth[i + 1] + full[i + 1]) *
            Math.min(0.1, 0.5 * seconds);
        flow = clamp(flow, -depth[i + 1], depth[i]);
        depth[i] -= flow;
        depth[i + 1] += flow;
      }
    }
  }
}
