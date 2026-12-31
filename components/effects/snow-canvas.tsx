"use client";

import { useEffect, useRef } from "react";
import { SnowLedge } from "../../lib/theme/snow-ledge";
import { findSurfaces, type Surface } from "../../lib/theme/snow-surfaces";
import { CELL, Snowdrift, type Ground } from "../../lib/theme/snowdrift";
import styles from "../layout/main-frame.module.css";

/** How fast a break runs along the snow, in px per second, and how far
    to each side of the pointer: only the snow right under it is cleared. */
const BREAK_SPEED = 1100;
const BREAK_REACH = 24;
/** The stretch at the end of a break where it peters out. */
const BREAK_FADE = 14;
/** How far snow slips back behind a break within a frame. Less than
    the fully cleared part, so one side's break never eats into the other's. */
const SLIP = 8;
const GRAVITY = 620;
/** How close to the snow a pointer has to come to break it, in px. */
const MOUSE_REACH = 4;
const TOUCH_REACH = 18;
/** Snow shallower than this isn't worth breaking, or it would never build. */
const DUSTING = 3;
/** How often to look for new buttons and cards to snow on, in ms. */
const SURFACE_SCAN = 600;
/** How many of the flakes meeting a surface land; the rest fall in front. */
const LANDING = 0.65;
/** How far to each side the pointer brushes snow off a surface. */
const BRUSH_REACH = 14;

type Flake = {
  x: number;
  y: number;
  radius: number;
  speed: number;
  sway: number;
  phase: number;
  alpha: number;
};
/** A button or card with snow on it, and where it is in the frame now. */
type Ledge = Surface & {
  snow: SnowLedge;
  x: number;
  y: number;
  showing: boolean;
};
type Chunk = { x: number; y: number; vx: number; vy: number; radius: number };
/** One end of a break, running outward from where the snow was touched. */
type Front = { x: number; direction: 1 | -1; left: number };

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
const random = (min: number, max: number) => min + Math.random() * (max - min);
const radiusOf = (element: Element, corner: "Top" | "Bottom") =>
  parseFloat(getComputedStyle(element)[`border${corner}LeftRadius`]) || 0;

/** Light grey with a fine grain, so the snow looks packed. */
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
 * Snow falling inside the main frame and settling into one drift over its
 * bottom edge and the navbar's notch (lib/snowdrift.ts). Flakes land where
 * they fall and add to it, and snow that gets too steep slides down. A pointer
 * or finger that touches it breaks a small gap right there, throwing up
 * clumps that fall back onto the snow, and then it builds up again. Using
 * the navbar leaves it alone.
 *
 * Flakes also land on the page's buttons, cards and pictures
 * (lib/snow-surfaces.ts), leaving a thin layer that moves with them and that
 * the pointer brushes off.
 *
 * The notch is the element marked data-snow-ledge (bottom-navigation.tsx). It
 * is measured every frame, as it moves while the names and settings open.
 * With reduced motion, the snow is drawn settled at the bottom only,
 * and nothing moves.
 */
export default function SnowCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const snow = snowPattern(context);
    const drift = new Snowdrift();
    let flakes: Flake[] = [];
    let chunks: Chunk[] = [];
    let fronts: Front[] = [];
    let ledges: Ledge[] = [];
    let scanned = -Infinity;
    // Kept while an element is scrolled away, so its snow is still there after.
    const ledgeSnow = new WeakMap<Element, SnowLedge>();
    let width = 0;
    let height = 0;
    let corner = 0;
    let ledge: Element | null = null;
    let ledgeRadius = 0;
    let notch: Ground["notch"] = null;
    let frame = 0;
    let last = 0;

    const newFlake = (y: number): Flake => ({
      x: random(0, width),
      y,
      radius: random(0.6, 1.6),
      speed: random(26, 66),
      sway: random(5, 16),
      phase: random(0, Math.PI * 2),
      alpha: random(0.4, 0.9),
    });

    /** Fits the snow to where the frame and the notch are now. */
    const measure = () => {
      if (!ledge?.isConnected) {
        ledge = document.querySelector("[data-snow-ledge]");
        ledgeRadius = ledge ? radiusOf(ledge, "Top") : 0;
      }
      notch = null;
      if (ledge) {
        const origin = canvas.getBoundingClientRect();
        const box = ledge.getBoundingClientRect();
        notch = {
          left: box.left - origin.left,
          right: box.right - origin.left,
          top: box.top - origin.top,
          radius: ledgeRadius,
        };
      }
      drift.setGround({ width, height, corner, notch });
    };

    /** Follows the page's surfaces as they scroll, move and come and go. */
    const measureLedges = (now: number) => {
      const origin = canvas.getBoundingClientRect();
      if (now - scanned > SURFACE_SCAN) {
        scanned = now;
        ledges = findSurfaces(origin).map((surface) => ({
          ...surface,
          snow: ledgeSnow.get(surface.element) ?? new SnowLedge(0, 0, 0),
          x: 0,
          y: 0,
          showing: false,
        }));
      }
      for (const ledge of ledges) {
        const box = ledge.element.getBoundingClientRect();
        ledge.x = box.left - origin.left;
        ledge.y = box.top - origin.top;
        ledge.showing =
          ledge.element.isConnected &&
          box.width > 0 &&
          ledge.y > 0 &&
          ledge.y < height &&
          ledge.clips.every((clip) => {
            const edge = clip.getBoundingClientRect();
            return (
              box.top >= edge.top - 1 &&
              box.top < edge.bottom &&
              box.left >= edge.left - 1 &&
              box.right <= edge.right + 1
            );
          });
        const { snow } = ledge;
        if (
          ledge.showing &&
          (Math.abs(snow.width - box.width) > 1 ||
            Math.abs(snow.height - box.height) > 1 ||
            snow.radius !== ledge.radius)
        ) {
          const resized = new SnowLedge(box.width, box.height, ledge.radius);
          if (snow.width)
            resized.depth.forEach((_, i) => {
              resized.depth[i] = Math.min(
                snow.depthAt((resized.xOf(i) / box.width) * snow.width),
                resized.full[i],
              );
            });
          ledge.snow = resized;
          ledgeSnow.set(ledge.element, resized);
        }
      }
    };

    /** Lands a flake that fell by `fall` this frame on a surface it met. */
    const landOnLedge = (flake: Flake, fall: number) => {
      for (const { snow, x, y, showing } of ledges) {
        if (!showing) continue;
        const surface = snow.surfaceAt(flake.x - x);
        if (surface === null) continue;
        const top = y + surface;
        if (flake.y < top || flake.y - fall >= top) continue;
        if (Math.random() > LANDING) continue;
        snow.add(flake.x - x, 10 + 14 * flake.radius);
        return true;
      }
      return false;
    };

    const resize = () => {
      const box = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = box.width;
      height = box.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      corner = canvas.parentElement
        ? radiusOf(canvas.parentElement, "Bottom")
        : 0;
      ledge = null;
      const count = clamp(Math.round((width * height) / 7500), 36, 160);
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

    /** Runs the breaks outward, ploughing the snow they pass. */
    const spreadBreaks = (seconds: number) => {
      const cells = Math.max(1, Math.round((BREAK_SPEED * seconds) / CELL));
      for (const front of fronts) {
        // Clear what slid back into the gap since the last frame.
        if (front.left > BREAK_FADE)
          for (let behind = CELL; behind <= SLIP; behind += CELL)
            drift.clear(front.x - front.direction * behind);
        for (let n = 0; n < cells && front.left > 0; n++) {
          const keep = 1 - clamp(front.left / BREAK_FADE, 0, 1);
          const depth = drift.plough(
            Math.round(front.x / CELL),
            front.direction,
            keep,
          );
          // About one clump per 15px, smaller off thin snow.
          if (depth > DUSTING && Math.random() < (CELL / 15) * (1 - keep))
            throwChunks(
              front.x,
              drift.surfaceAt(front.x) - depth / 2,
              front.direction,
              clamp(0.45 + depth / 32, 0.5, 1.1),
            );
          front.x += front.direction * CELL;
          front.left -= CELL;
          if (front.x < 0 || front.x > width) front.left = 0;
        }
      }
      fronts = fronts.filter((front) => front.left > 0);
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);
      context.fillStyle = "#fff";
      for (const flake of flakes) {
        context.globalAlpha = flake.alpha;
        context.beginPath();
        context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
      context.fillStyle = snow;
      context.beginPath();
      const { ground, depth } = drift;
      for (let i = 0; i < ground.length; i++)
        context.lineTo(i * CELL, ground[i] - depth[i]);
      // Back along the ground, a touch below it so no gap shows.
      for (let i = ground.length - 1; i >= 0; i--)
        context.lineTo(i * CELL, ground[i] + 0.5);
      context.fill();
      for (const { snow: layer, x, y, showing } of ledges) {
        if (!showing) continue;
        context.save();
        // The grain moves along with the element too.
        context.translate(x, y);
        context.beginPath();
        const count = layer.depth.length;
        for (let i = 0; i < count; i++)
          context.lineTo(layer.xOf(i), layer.ground[i] - layer.depth[i]);
        for (let i = count - 1; i >= 0; i--)
          context.lineTo(
            layer.xOf(i),
            // Over the element's edge a little, where there is snow.
            layer.ground[i] + Math.min(1, layer.depth[i]),
          );
        context.fill();
        context.restore();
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
      measureLedges(now);
      spreadBreaks(seconds);
      drift.step(seconds);
      for (const ledge of ledges) if (ledge.showing) ledge.snow.step(seconds);
      // A slow breeze that changes direction, on top of each flake's sway.
      const breeze = 9 * Math.sin(now / 5200) + 5 * Math.sin(now / 1900);
      for (const flake of flakes) {
        flake.phase += seconds * 0.9;
        flake.y += flake.speed * seconds;
        flake.x +=
          (breeze * flake.radius + Math.cos(flake.phase) * flake.sway) *
          seconds;
        if (flake.x < -4) flake.x = width + 4;
        else if (flake.x > width + 4) flake.x = -4;
        if (flake.y >= drift.surfaceAt(flake.x)) {
          drift.add(flake.x, 5 + 7 * flake.radius);
          Object.assign(flake, newFlake(-4));
        } else if (landOnLedge(flake, flake.speed * seconds))
          Object.assign(flake, newFlake(-4));
      }
      chunks = chunks.filter((chunk) => {
        chunk.vy += GRAVITY * seconds;
        chunk.x += chunk.vx * seconds;
        chunk.y += chunk.vy * seconds;
        if (chunk.vy < 0 || chunk.y < drift.surfaceAt(chunk.x)) return true;
        if (chunk.x >= 0 && chunk.x <= width)
          drift.add(chunk.x, Math.PI * chunk.radius ** 2);
        return false;
      });
      draw();
    };

    const drawStill = () => {
      chunks = [];
      fronts = [];
      ledges = [];
      scanned = -Infinity;
      measure();
      drift.fill();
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

    // The pointer's last height, so a quick swipe across the snow still counts.
    let previousY: number | null = null;
    const touch = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      const reach = event.pointerType === "mouse" ? MOUSE_REACH : TOUCH_REACH;
      const fromY = event.type === "pointerdown" ? y : (previousY ?? y);
      previousY = y;
      if (motion.matches || x < 0 || x > width) return;
      // The navbar is for navigating: using it leaves the snow alone.
      if (event.target instanceof Node && ledge?.contains(event.target)) return;
      for (const { snow: layer, x: left, y: top, showing } of ledges) {
        const surface = showing ? layer.surfaceAt(x - left) : null;
        if (surface === null || layer.depthAt(x - left) < 1) continue;
        if (Math.max(y, fromY) < top + surface - reach) continue;
        if (Math.min(y, fromY) > top + MOUSE_REACH) continue;
        for (const side of [-1, 1])
          throwChunks(x + side * 4, top + surface, side, 0.5);
        layer.brush(x - left, BRUSH_REACH);
      }
      if (fronts.length > 6) return;
      if (drift.depthAt(x) < DUSTING) return;
      const top = drift.surfaceAt(x) - reach;
      if (Math.max(y, fromY) < top || Math.min(y, fromY) > height) return;
      fronts.push(
        { x, direction: -1, left: BREAK_REACH },
        { x: x + CELL, direction: 1, left: BREAK_REACH },
      );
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
    const bar = document.querySelector("[data-snow-ledge]");
    if (bar) ledgeObserver.observe(bar);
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
