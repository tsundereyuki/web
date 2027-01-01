"use client";

import { useEffect, useRef } from "react";
import {
  frameBays,
  outlinePath,
  type Bay,
  type BaySide,
} from "@/lib/frame-outline";
import styles from "./main-frame.module.css";

const WIDTH = 1.5;

/** The corner of each bay that carries its rounding. */
const ROUNDED = {
  "top-left": "borderBottomRightRadius",
  "top-right": "borderBottomLeftRadius",
  "bottom-right": "borderTopLeftRadius",
  bottom: "borderTopLeftRadius",
} as const satisfies Record<BaySide, keyof CSSStyleDeclaration>;

/**
 * A line in the accent colour around the frame, with a brighter stretch running
 * along it. The line is a clip-path that only changes with the outline; what
 * runs is a gradient turning behind it, by transform alone, so it costs the
 * page no painting.
 */
export default function FrameLine() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const line = root.current!;
    let frame = 0;

    const draw = () => {
      frame = 0;
      const box = line.getBoundingClientRect();
      const radius = parseFloat(getComputedStyle(line).borderTopLeftRadius);
      const bays: Partial<Record<BaySide, Bay>> = {};
      let moving = false;
      for (const [side, element] of frameBays.get()) {
        moving ||= element
          .getAnimations()
          .some((animation) => animation.playState === "running");
        const bay = element.getBoundingClientRect();
        // Growing out of the corner: not past the frame's own rounding yet.
        if (bay.width <= radius || bay.height <= radius) continue;
        bays[side] = {
          left: bay.left - box.left,
          top: bay.top - box.top,
          right: bay.right - box.left,
          bottom: bay.bottom - box.top,
          // Scaled along with it.
          radius:
            parseFloat(getComputedStyle(element)[ROUNDED[side]]) *
            (bay.width / element.offsetWidth),
        };
      }
      const outline = { width: box.width, height: box.height, radius, bays };
      line.style.clipPath = `path(evenodd, "${outlinePath(outline)}${outlinePath(outline, WIDTH)}")`;
      line.style.setProperty(
        "--reach",
        `${Math.ceil(Math.hypot(box.width, box.height))}`,
      );
      line.dataset.drawn = "";
      // Sizes are observed below; transforms have to be followed.
      if (moving) frame = requestAnimationFrame(draw);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(draw);
    };

    // Its callbacks run before the paint, so the line keeps up with the notch.
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      draw();
    });
    const observe = () => {
      observer.disconnect();
      observer.observe(line);
      for (const element of frameBays.get().values())
        observer.observe(element, { box: "border-box" });
      schedule();
    };
    observe();
    const unsubscribe = frameBays.subscribe(observe);
    return () => {
      unsubscribe();
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={root} className={styles.frameLine} aria-hidden="true">
      <span />
    </div>
  );
}
