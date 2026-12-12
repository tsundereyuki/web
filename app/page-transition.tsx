"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { MotionConfig, motion } from "motion/react";
import { markSection, sectionEntryDirection } from "./lib/section-transition";

const PageReadyContext = createContext(true);

export function usePageReady() {
  return useContext(PageReadyContext);
}

/** Navbar order, left to right: moving right slides the new page in from the right. */
const PAGE_ORDER = ["/", "/developing", "/more"];
const SLIDE_DISTANCE = 40;

const pageIndex = (path: string) => {
  // The deepest matching page wins.
  for (let index = PAGE_ORDER.length - 1; index >= 0; index--) {
    const page = PAGE_ORDER[index];
    if (path === page || (page !== "/" && path.startsWith(`${page}/`)))
      return index;
  }
  return PAGE_ORDER.length;
};

export default function PageTransition({
  children,
  effects,
  persistent,
}: {
  children: React.ReactNode;
  effects?: React.ReactNode;
  persistent?: React.ReactNode;
}) {
  const pathname = usePathname();
  const wrapper = useRef<HTMLDivElement>(null);
  // Track the previous page to pick the slide direction. The first paint
  // (direction 0) doesn't animate; only client-side navigations do, including
  // coming back from the docs, which slides the site in from the left.
  const [route, setRoute] = useState(() => ({
    path: pathname,
    direction: sectionEntryDirection("site"),
  }));
  useEffect(() => markSection("site"), []);
  if (route.path !== pathname) {
    const step = pageIndex(pathname) - pageIndex(route.path);
    setRoute({ path: pathname, direction: step < 0 ? -1 : 1 });
  }
  return (
    <PageReadyContext.Provider value>
      <MotionConfig reducedMotion="user">
        {effects}
        {persistent}
        {/*
          Re-keyed per route so each new page fades and slides in sideways.
          Only `transform` and `opacity` animate, as full values (not `x`), so
          Motion hands them to the compositor (Web Animations API) and the slide
          stays smooth while the new page is still mounting. The wrapper's
          padding keeps position: fixed children in place during the slide
          (see portfolio-navbar.module.css).
        */}
        <motion.div
          key={pathname}
          ref={wrapper}
          className="page-transition-content relative [z-index:1] [min-height:100svh]"
          initial={
            route.direction
              ? {
                  opacity: 0,
                  transform: `translateX(${route.direction * SLIDE_DISTANCE}px)`,
                }
              : false
          }
          animate={{ opacity: 1, transform: "translateX(0px)" }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          onAnimationComplete={() => {
            // Motion leaves translateX(0px) behind once it settles; clear it a
            // frame later so the wrapper stops being a containing block for
            // fixed children and its own compositing layer.
            requestAnimationFrame(() => {
              wrapper.current?.style.setProperty("transform", "none");
            });
          }}
        >
          {children}
        </motion.div>
      </MotionConfig>
    </PageReadyContext.Provider>
  );
}
