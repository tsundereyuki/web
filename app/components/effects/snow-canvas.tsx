"use client";

import { useEffect, useRef } from "react";
import styles from "../layout/main-frame.module.css";

/** Heights are kept per column across a drift, so a drift can change width. */
const COLUMNS = 160;
/** Seconds for a drift to build up fully. */
const GROW_SECONDS = 9;
/** How fast a break runs along a drift, in px per second. */
const BREAK_SPEED = 1100;
const GRAVITY = 620;
/** How close to the snow a pointer has to come to break it, in px. */
const MOUSE_REACH = 4;
const TOUCH_REACH = 18;

type Drift = {
  left: number;
  right: number;
  /** Full thickness, in px. */
  depth: number;
  /** Radius over which each end tapers off. */
  leftRadius: number;
  rightRadius: number;
  /** The y of the surface the snow lies on, at an x. */
  base: (x: number) => number;
  /** How far down from the snow a pointer still touches it. */
  touchDepth: number;
};
type Pile = {
  /** How built up each column is, 0 to 1. */
  heights: Float32Array;
  seed: number;
  drift: Drift | null;
  /** A break in progress: the span already broken, as fractions of the drift. */
  gap: { from: number; to: number } | null;
};
type Flake = {
  x: number;
  y: number;
  radius: number;
  speed: number;
  sway: number;
  phase: number;
  alpha: number;
};
type Chunk = { x: number; y: number; vx: number; vy: number; radius: number };

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
const smooth = (value: number) => {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};
const random = (min: number, max: number) => min + Math.random() * (max - min);
/** How far a quarter circle has risen at `distance` from its start. */
const arc = (distance: number, radius: number) =>
  radius <= 0 || distance >= radius
    ? radius
    : Math.sqrt(radius * radius - (radius - distance) ** 2);

const newPile = (seed: number): Pile => ({
  heights: new Float32Array(COLUMNS),
  seed,
  drift: null,
  gap: null,
});

/** The y of the snow's surface at a fraction of the way along the drift. */
function surface(pile: Pile, drift: Drift, at: number) {
  const width = drift.right - drift.left;
  const x = drift.left + at * width;
  const position = at * (COLUMNS - 1);
  const index = Math.min(Math.floor(position), COLUMNS - 2);
  const mix = position - index;
  let height = pile.heights[index] * (1 - mix) + pile.heights[index + 1] * mix;
  // Gentle, uneven waves, and rounded ends.
  height *=
    0.84 +
    0.1 * Math.sin(x / 47 + pile.seed) +
    0.08 * Math.sin(x / 21 + pile.seed * 2.3);
  const { leftRadius, rightRadius } = drift;
  if (leftRadius) height *= arc(x - drift.left, leftRadius) / leftRadius;
  if (rightRadius) height *= arc(drift.right - x, rightRadius) / rightRadius;
  if (pile.gap) {
    // Snow slopes down to the break, bulging just ahead of it.
    const ahead =
      at < pile.gap.from
        ? (pile.gap.from - at) * width
        : at > pile.gap.to
          ? (at - pile.gap.to) * width
          : 0;
    height *=
      smooth(ahead / 16) * (1 + 0.6 * Math.exp(-(((ahead - 20) / 13) ** 2)));
  }
  return drift.base(x) - height * drift.depth;
}

/** Light grey with a fine grain, so drifts look like packed snow. */
function snowPattern(context: CanvasRenderingContext2D) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 128;
  const paint = tile.getContext("2d");
  if (!paint) return "#e6e6e4";
  const image = paint.createImageData(128, 128);
  for (let i = 0; i < image.data.length; i += 4) {
    const shade = 230 + random(-13, 13);
    image.data[i] = image.data[i + 1] = image.data[i + 2] = shade;
    image.data[i + 3] = 255;
  }
  paint.putImageData(image, 0, 0);
  return context.createPattern(tile, "repeat") ?? "#e6e6e4";
}

/**
 * Snow falling inside the main frame. It builds up on the navbar's notch and
 * on the frame's bottom edge either side of it, and a pointer or finger that
 * touches a drift breaks it: the break runs outward from that point, throwing
 * clumps up, and the snow starts building again.
 *
 * The notch is the element marked data-snow-ledge (bottom-navigation.tsx). It
 * is measured every frame, as it moves while the names and settings open.
 * With reduced motion, the drifts are drawn settled and nothing moves.
 */
export default function SnowCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const snow = snowPattern(context);
    const floorLeft = newPile(1.3);
    const floorRight = newPile(4.1);
    const notchTop = newPile(2.6);
    const piles = [floorLeft, floorRight, notchTop];
    let flakes: Flake[] = [];
    let chunks: Chunk[] = [];
    let width = 0;
    let height = 0;
    let frameRadius = 0;
    let ledge: Element | null = null;
    let ledgeRadius = 0;
    let frame = 0;
    let last = 0;

    const newFlake = (y: number): Flake => ({
      x: random(0, width),
      y,
      radius: random(0.6, 1.5),
      speed: random(22, 58),
      sway: random(4, 14),
      phase: random(0, Math.PI * 2),
      alpha: random(0.35, 0.85),
    });

    /** Fits the drifts to where the frame and the notch are now. */
    const measure = () => {
      if (!ledge?.isConnected) {
        ledge = document.querySelector("[data-snow-ledge]");
        ledgeRadius = ledge
          ? parseFloat(getComputedStyle(ledge).borderTopLeftRadius) || 0
          : 0;
      }
      const corner = (x: number) => {
        const edge = Math.min(x, width - x);
        return edge < frameRadius
          ? height - frameRadius + arc(edge, frameRadius)
          : height;
      };
      if (!ledge) {
        floorLeft.drift = {
          left: 0,
          right: width,
          depth: 17,
          leftRadius: frameRadius,
          rightRadius: frameRadius,
          base: corner,
          touchDepth: 0,
        };
        floorRight.drift = notchTop.drift = null;
        return;
      }
      const origin = canvas.getBoundingClientRect();
      const box = ledge.getBoundingClientRect();
      const left = box.left - origin.left;
      const right = box.right - origin.left;
      const top = box.top - origin.top;
      const radius = ledgeRadius;
      const floor = { depth: 17, touchDepth: 0 };
      // The floor curves up into the notch at its foot.
      const foot = (distance: number) =>
        distance < radius ? height - radius + arc(distance, radius) : height;
      floorLeft.drift = {
        ...floor,
        left: 0,
        right: left,
        leftRadius: frameRadius,
        rightRadius: radius,
        base: (x) => Math.min(corner(x), foot(left - x)),
      };
      floorRight.drift = {
        ...floor,
        left: right,
        right: width,
        leftRadius: radius,
        rightRadius: frameRadius,
        base: (x) => Math.min(corner(x), foot(x - right)),
      };
      notchTop.drift = {
        left,
        right,
        depth: 15,
        leftRadius: radius,
        rightRadius: radius,
        base: (x) =>
          top +
          radius -
          arc(Math.max(0, Math.min(x - left, right - x)), radius),
        // The bar itself counts: touching it shakes the snow off.
        touchDepth: box.height,
      };
    };

    const resize = () => {
      const box = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = box.width;
      height = box.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      frameRadius = canvas.parentElement
        ? parseFloat(
            getComputedStyle(canvas.parentElement).borderBottomLeftRadius,
          ) || 0
        : 0;
      ledge = null;
      const count = clamp(Math.round((width * height) / 11000), 30, 130);
      flakes = Array.from({ length: count }, () => newFlake(random(0, height)));
    };

    const throwChunks = (x: number, y: number, side: number, size: number) => {
      const vx = side * random(10, 90) + random(-25, 25);
      const vy = -random(90, 230);
      // Each clump is a few lumps that travel nearly together.
      for (let i = Math.ceil(random(0, 3)); i > 0; i--) {
        chunks.push({
          x: x + random(-4, 4),
          y: y + random(-3, 3),
          vx: vx + random(-14, 14),
          vy: vy + random(-22, 22),
          radius: random(1, 3) * size,
        });
      }
    };

    /** Runs a break outward, clearing the columns it passes. */
    const spreadBreak = (pile: Pile, drift: Drift, seconds: number) => {
      const { gap } = pile;
      if (!gap) return;
      const span = drift.right - drift.left;
      const step = (BREAK_SPEED * seconds) / Math.max(span, 1);
      const from = gap.from - step;
      const to = gap.to + step;
      for (let i = 0; i < COLUMNS; i++) {
        const at = i / (COLUMNS - 1);
        const passed =
          (at >= from && at <= gap.from) || (at >= gap.to && at <= to);
        if (!passed) continue;
        const size = pile.heights[i];
        // About one clump per 15px, fewer and smaller off thin snow.
        if (size > 0.12 && Math.random() < span / COLUMNS / 15) {
          const x = drift.left + at * span;
          throwChunks(
            x,
            drift.base(x) - (size * drift.depth) / 2,
            at <= gap.from ? -1 : 1,
            0.45 + 0.55 * size,
          );
        }
        pile.heights[i] = 0;
      }
      pile.gap = from <= 0 && to >= 1 ? null : { from, to };
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);
      context.fillStyle = "#fff";
      for (const flake of flakes) {
        context.globalAlpha = flake.alpha;
        context.beginPath();
        context.arc(
          flake.x + Math.sin(flake.phase) * flake.sway,
          flake.y,
          flake.radius,
          0,
          Math.PI * 2,
        );
        context.fill();
      }
      context.globalAlpha = 1;
      context.fillStyle = snow;
      for (const pile of piles) {
        const { drift } = pile;
        if (!drift || drift.right - drift.left < 2) continue;
        const span = drift.right - drift.left;
        const steps = Math.ceil(span / 2);
        context.beginPath();
        for (let i = 0; i <= steps; i++)
          context.lineTo(
            drift.left + (i / steps) * span,
            surface(pile, drift, i / steps),
          );
        // Back along the ledge, a touch below it so no gap shows.
        for (let i = steps; i >= 0; i--) {
          const x = drift.left + (i / steps) * span;
          context.lineTo(x, drift.base(x) + 0.5);
        }
        context.fill();
      }
      context.fillStyle = "#ededeb";
      for (const chunk of chunks) {
        context.beginPath();
        context.arc(chunk.x, chunk.y, chunk.radius, 0, Math.PI * 2);
        context.fill();
      }
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const seconds = Math.min((now - last) / 1000, 0.05);
      last = now;
      measure();
      for (const pile of piles) {
        for (let i = 0; i < COLUMNS; i++) {
          const at = i / (COLUMNS - 1);
          // Snow waits for the break to finish before settling in its wake.
          if (pile.gap && at >= pile.gap.from && at <= pile.gap.to) continue;
          pile.heights[i] = Math.min(
            1,
            pile.heights[i] + seconds / GROW_SECONDS,
          );
        }
        if (pile.drift) spreadBreak(pile, pile.drift, seconds);
      }
      for (const flake of flakes) {
        flake.y += flake.speed * seconds;
        flake.phase += seconds * 0.9;
        if (flake.y > height) Object.assign(flake, newFlake(-4));
      }
      for (const chunk of chunks) {
        chunk.vy += GRAVITY * seconds;
        chunk.x += chunk.vx * seconds;
        chunk.y += chunk.vy * seconds;
      }
      chunks = chunks.filter((chunk) => chunk.y < height + 8);
      draw();
    };

    const drawStill = () => {
      for (const pile of piles) {
        pile.heights.fill(1);
        pile.gap = null;
      }
      chunks = [];
      measure();
      draw();
    };

    const start = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (motion.matches) drawStill();
      else if (!document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    // The pointer's last height, so a quick swipe across a drift still counts.
    let previousY: number | null = null;
    const touch = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      const mouse = event.pointerType === "mouse";
      const fromY = event.type === "pointerdown" ? y : (previousY ?? y);
      previousY = y;
      if (motion.matches) return;
      const reach = mouse ? MOUSE_REACH : TOUCH_REACH;
      for (const pile of piles) {
        const { drift } = pile;
        if (!drift || pile.gap || x < drift.left || x > drift.right) continue;
        const at = (x - drift.left) / (drift.right - drift.left);
        // Leave a fresh dusting alone, or moving over it would never let it build.
        if (pile.heights[Math.round(at * (COLUMNS - 1))] < 0.12) continue;
        const top = surface(pile, drift, at) - reach;
        const bottom = drift.base(x) + drift.touchDepth + reach;
        if (Math.max(y, fromY) >= top && Math.min(y, fromY) <= bottom)
          pile.gap = { from: at, to: at };
      }
    };
    const forget = () => {
      previousY = null;
    };

    const observer = new ResizeObserver(() => {
      resize();
      if (motion.matches) drawStill();
    });
    resize();
    observer.observe(canvas);
    // Without the frame loop, redraw when the notch changes size.
    const ledgeObserver = new ResizeObserver(() => {
      if (motion.matches) drawStill();
    });
    const notch = document.querySelector("[data-snow-ledge]");
    if (notch) ledgeObserver.observe(notch);
    start();
    motion.addEventListener("change", start);
    document.addEventListener("visibilitychange", start);
    window.addEventListener("pointermove", touch, { passive: true });
    window.addEventListener("pointerdown", touch, { passive: true });
    window.addEventListener("pointerup", forget);
    window.addEventListener("pointercancel", forget);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      ledgeObserver.disconnect();
      motion.removeEventListener("change", start);
      document.removeEventListener("visibilitychange", start);
      window.removeEventListener("pointermove", touch);
      window.removeEventListener("pointerdown", touch);
      window.removeEventListener("pointerup", forget);
      window.removeEventListener("pointercancel", forget);
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.snow} data-snow />;
}
