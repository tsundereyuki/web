"use client";

import { useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { morePageIndex } from "../../lib/more/more-pages";

const SLIDE_DISTANCE = 40;

/**
 * The site's page slide only runs when the path changes, and every More view
 * shares /more. This re-keys on ?page so opening a view, or going back to the
 * hub, slides the same way: views later in the list come in from the right.
 */
export default function MoreTransition({
  page,
  children,
}: {
  page: string | undefined;
  children: ReactNode;
}) {
  const wrapper = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ page, direction: 0 });
  if (view.page !== page) {
    setView({
      page,
      direction: morePageIndex(page) < morePageIndex(view.page) ? -1 : 1,
    });
  }
  return (
    <motion.div
      key={page ?? "hub"}
      ref={wrapper}
      className="flex min-h-0 w-full flex-1 flex-col"
      initial={
        view.direction
          ? {
              opacity: 0,
              transform: `translateX(${view.direction * SLIDE_DISTANCE}px)`,
            }
          : false
      }
      animate={{ opacity: 1, transform: "translateX(0px)" }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      // A leftover transform would trap the birthday confetti (position:
      // fixed) inside this box, so clear it once the slide settles.
      onAnimationComplete={() =>
        requestAnimationFrame(() =>
          wrapper.current?.style.setProperty("transform", "none"),
        )
      }
    >
      {children}
    </motion.div>
  );
}
