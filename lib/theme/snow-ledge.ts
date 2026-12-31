import { CELL } from "./snowdrift";

/**
 * The snow lying on top of one button, card or picture in winter mode: a row
 * of columns like the drift (snowdrift.ts), but relative to the element's top
 * left corner, so the snow moves along with it.
 */

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
/** How far a rounded top may fall away before snow slips off it. */
const ROUNDING = 5;
/** The length over which the snow thins out at either end. */
const TAPER = 7;

export class SnowLedge {
  /** How far below the element's top each column's ground is. */
  readonly ground: Float32Array;
  readonly depth: Float32Array;
  /** The deepest each column gets. */
  readonly full: Float32Array;

  constructor(
    readonly width: number,
    readonly height: number,
    readonly radius: number,
  ) {
    const count = Math.max(2, Math.ceil(width / CELL) + 1);
    const round = Math.min(radius, width / 2, height / 2);
    // Small buttons only take a thin layer.
    const level = clamp(height * 0.13, 2.5, 7);
    this.depth = new Float32Array(count);
    this.ground = new Float32Array(count);
    this.full = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const x = this.xOf(i);
      const edge = Math.min(x, width - x);
      const drop =
        edge >= round ? 0 : round - Math.sqrt(round ** 2 - (round - edge) ** 2);
      this.ground[i] = drop;
      this.full[i] =
        level *
        (0.85 + 0.12 * Math.sin(x / 19 + width) + 0.08 * Math.sin(x / 8)) *
        Math.sqrt(clamp(edge / TAPER, 0, 1)) *
        clamp(1 - drop / ROUNDING, 0, 1);
    }
  }

  /** Where a column is, from the element's left. The last is at its right. */
  xOf(i: number) {
    return Math.min(i * CELL, this.width);
  }
  private column(x: number) {
    return clamp(Math.round(x / CELL), 0, this.depth.length - 1);
  }
  /** The snow's surface at x, or null where snow can't lie. */
  surfaceAt(x: number) {
    if (x < 0 || x > this.width) return null;
    const i = this.column(x);
    return this.full[i] > 0 ? this.ground[i] - this.depth[i] : null;
  }
  depthAt(x: number) {
    return this.depth[this.column(x)];
  }

  /** Lands an amount of snow (an area, in px²) at x, as a small mound. */
  add(x: number, area: number) {
    const centre = this.column(x);
    [0.08, 0.12, 0.18, 0.24, 0.18, 0.12, 0.08].forEach((share, k) => {
      const i = centre + k - 3;
      if (i < 0 || i >= this.depth.length) return;
      this.depth[i] = Math.min(
        this.depth[i] + (area * share) / CELL,
        this.full[i],
      );
    });
  }

  /** Brushes the snow off around x. */
  brush(x: number, reach: number) {
    const first = Math.max(0, Math.ceil((x - reach) / CELL));
    const last = Math.min(
      this.depth.length - 1,
      Math.floor((x + reach) / CELL),
    );
    for (let i = first; i <= last; i++) {
      // Sloping back up to the snow left beside the gap.
      const keep = clamp(Math.abs(i * CELL - x) / reach, 0, 1) ** 3;
      this.depth[i] *= keep;
    }
  }

  /** Lets fine snow gather and mounds even out. */
  step(seconds: number) {
    const { depth, full } = this;
    const spread = Math.min(0.25, 1.5 * seconds);
    for (let i = 0; i < depth.length; i++)
      depth[i] += (full[i] - depth[i]) * Math.min(1, 0.015 * seconds);
    for (let i = 0; i < depth.length - 1; i++) {
      const flow = (depth[i] - depth[i + 1]) * spread;
      // Never onto a rounded corner that can't hold it.
      if (flow > 0 ? depth[i + 1] >= full[i + 1] : depth[i] >= full[i])
        continue;
      depth[i] -= flow;
      depth[i + 1] += flow;
    }
  }
}
