"use client";

import { type CSSProperties, useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Spinner } from "@/components/ui/spinner";
import styles from "./model-status.module.css";

/** A percentage while the model loads. */
export type Status = number | "ready" | "failed";

/** Its corners. Two have to fit in its height. */
const RADIUS = 12;
/** As the top corners' edges grow (lib/status/status-morph.ts). */
const GROW = { duration: 0.56, ease: [0.32, 0.72, 0, 1] as const };

/** The edge that shows: from the frame's bottom, over it, to the frame's side. */
function edgePath(edge: HTMLElement) {
  const { width, height } = edge.getBoundingClientRect();
  const r = parseFloat(getComputedStyle(edge).borderTopLeftRadius);
  const side = parseFloat(getComputedStyle(edge, "::before").width);
  const arc = (radius: number, sweep: 0 | 1, x: number, y: number) =>
    `A${radius} ${radius} 0 0 ${sweep} ${x} ${y}`;
  // It lies a pixel over the border at the right and bottom.
  const right = width - 1;
  const bottom = height - 1;
  return [
    `M${-r} ${bottom}`,
    arc(r, 0, 0, bottom - r),
    `V${r}`,
    arc(r, 1, r, 0),
    `H${right - side}`,
    arc(side, 0, right, -side),
  ].join("");
}

/**
 * How far the Live2D character has loaded, in the frame's bottom right corner.
 * The outer border grows out of that corner behind it, and back into it. On
 * phones it's only the text, in the border under the navbar.
 */
export default function ModelStatus({ status }: { status: Status }) {
  const content = useRef<HTMLDivElement>(null);
  const edge = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const reducedMotion = useReducedMotion();
  const loading = typeof status === "number";

  useLayoutEffect(() => {
    const element = edge.current!;
    const measure = () => setWidth(content.current!.offsetWidth);
    const contentObserver = new ResizeObserver(measure);
    contentObserver.observe(content.current!);
    measure();
    const draw = () => {
      const d = edgePath(element);
      for (const path of element.querySelectorAll("path"))
        path.setAttribute("d", d);
    };
    const edgeObserver = new ResizeObserver(draw);
    edgeObserver.observe(element);
    return () => {
      contentObserver.disconnect();
      edgeObserver.disconnect();
    };
  }, []);

  // Once the border has made room, and gone before it closes in.
  const fade = {
    initial: { opacity: 0 },
    animate: {
      opacity: 1,
      transition: { duration: 0.25, delay: reducedMotion ? 0 : 0.2 },
    },
    exit: { opacity: 0, transition: { duration: 0.15 } },
  };
  return (
    <div
      className={styles.status}
      data-loading={loading || undefined}
      data-snow-ignore
      aria-hidden="true"
    >
      <motion.div
        ref={edge}
        className={styles.edge}
        style={{ "--r": `${RADIUS}px` } as CSSProperties}
        initial={{ "--grown": 0, "--width": "0px" }}
        animate={{ "--grown": 1, "--width": `${width}px` }}
        exit={{ "--grown": 0, "--width": "0px" }}
        transition={reducedMotion ? { duration: 0 } : GROW}
      >
        <motion.svg className={styles.line} {...fade}>
          <path />
          <path pathLength={100} className={styles.run} />
        </motion.svg>
      </motion.div>
      <motion.div ref={content} className={styles.content} {...fade}>
        {loading && <Spinner className={styles.spinner} label={null} />}
        {loading ? (
          <span>
            loading<span className={styles.what}> model</span>
          </span>
        ) : (
          <span>model</span>
        )}
        <span className={styles.value}>{loading ? `${status}%` : status}</span>
      </motion.div>
    </div>
  );
}
