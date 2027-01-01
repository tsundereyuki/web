"use client";

import { type CSSProperties, useLayoutEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { frameBays } from "@/lib/frame-outline";
import { Spinner } from "@/components/ui/spinner";
import styles from "./model-status.module.css";

/** A percentage while the model loads. */
export type Status = number | "ready" | "failed";

/** Its corners. Two have to fit in its height. */
const RADIUS = 12;

/** The edge that shows: from the frame's bottom, over it, to the frame's side. */
function edge(width: number, height: number) {
  const r = RADIUS;
  const arc = (sweep: 0 | 1, x: number, y: number) =>
    `A${r} ${r} 0 0 ${sweep} ${x} ${y}`;
  // It lies a pixel over the border at the right and bottom.
  const right = width - 1;
  const bottom = height - 1;
  return [
    `M${-r} ${bottom}`,
    arc(0, 0, bottom - r),
    `V${r}`,
    arc(1, r, 0),
    `H${right - r}`,
    arc(0, right, -r),
  ].join("");
}

/** How far the Live2D character has loaded, in the frame's bottom right corner. */
export default function ModelStatus({ status }: { status: Status }) {
  const root = useRef<HTMLDivElement>(null);
  const [path, setPath] = useState<string>();
  const loading = typeof status === "number";

  useLayoutEffect(() => {
    const element = root.current!;
    const measure = () =>
      setPath(edge(element.offsetWidth, element.offsetHeight));
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    const closeBay = frameBays.add("bottom-right", element);
    return () => {
      observer.disconnect();
      closeBay();
    };
  }, []);

  return (
    <motion.div
      ref={root}
      className={styles.status}
      style={{ "--r": `${RADIUS}px` } as CSSProperties}
      data-loading={loading || undefined}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      data-snow-ignore
      aria-hidden="true"
    >
      <svg className={styles.line}>
        <path d={path} />
        <path d={path} pathLength={100} className={styles.run} />
      </svg>
      {loading && <Spinner className={styles.spinner} label={null} />}
      <span className={styles.name}>{loading ? "loading model" : "model"}</span>
      <span className={styles.value}>{loading ? `${status}%` : status}</span>
    </motion.div>
  );
}
