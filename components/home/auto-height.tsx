"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

/** Animate UI's Auto Height spring (motionTokens.spring.height). */
const SPRING = {
  type: "spring",
  stiffness: 300,
  damping: 30,
  bounce: 0,
  restDelta: 0.01,
} as const;

/**
 * Animate UI's Auto Height effect: when the content's height changes, the
 * box springs to it, so whatever follows glides instead of jumping. Unlike
 * the library primitive, it keeps its natural height until the first change,
 * so nothing is hidden or animated on load (or before hydration).
 */
export default function AutoHeight({ children }: { children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");
  const reduce = useReducedMotion();

  useLayoutEffect(() => {
    const node = inner.current;
    if (!node) return;
    let last = node.offsetHeight;
    const observer = new ResizeObserver(() => {
      const next = node.offsetHeight;
      if (next === last) return;
      last = next;
      setHeight(next);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <motion.div
      initial={false}
      animate={{ height }}
      transition={reduce ? { duration: 0 } : SPRING}
      style={{ overflow: "hidden" }}
    >
      {/* flow-root keeps the paragraph's margins inside the measured box. */}
      <div ref={inner} style={{ display: "flow-root" }}>
        {children}
      </div>
    </motion.div>
  );
}
