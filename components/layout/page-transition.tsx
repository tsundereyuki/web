"use client";

import {
  Suspense,
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { MotionConfig, motion } from "motion/react";
import {
  markSection,
  sectionEntryDirection,
} from "../../lib/transitions/section-transition";
import { findTab, TABS, tabIndex, type TabId } from "../../lib/tabs";

const PageReadyContext = createContext(true);

export function usePageReady() {
  return useContext(PageReadyContext);
}

const SLIDE_DISTANCE = 40;

/** Navbar order, left to right: moving right slides the new page in from the right. */
const pageIndex = (path: string, tab: TabId) =>
  path === "/" ? tabIndex(tab) : TABS.length;

/**
 * Reports the page and the ?tab open on it. It reads search params, so it sits in its own
 * Suspense boundary and statically rendered pages keep their HTML. The layout
 * effect lands before paint, so a tab switch never shows unanimated.
 */
function LocationReader({
  onChange,
}: {
  onChange: (location: Location) => void;
}) {
  const path = usePathname();
  const tab = findTab(useSearchParams()?.get("tab"));
  useLayoutEffect(() => onChange({ path, tab }), [path, tab, onChange]);
  return null;
}

type Location = { path: string; tab: TabId };

export default function PageTransition({
  children,
  effects,
  persistent,
}: {
  children: React.ReactNode;
  effects?: React.ReactNode;
  persistent?: React.ReactNode;
}) {
  const wrapper = useRef<HTMLDivElement>(null);
  // Track the previous page to pick the slide direction. The first paint
  // (direction 0) doesn't animate; only client-side navigations do, including
  // coming back from the docs, which slides the site in from the left.
  // The first report on load only records where we are; each later one is a
  // switch, and `count` re-keys the page so it slides in.
  const [location, setLocation] = useState<Location | null>(null);
  const [route, setRoute] = useState<{
    location: Location | null;
    count: number;
    direction: number;
  }>(() => ({
    location: null,
    count: 0,
    direction: sectionEntryDirection("site"),
  }));
  useEffect(() => markSection("site"), []);
  if (location && location !== route.location) {
    if (!route.location) setRoute({ ...route, location });
    else {
      const step =
        pageIndex(location.path, location.tab) -
        pageIndex(route.location.path, route.location.tab);
      setRoute({
        location,
        count: route.count + 1,
        direction: step < 0 ? -1 : 1,
      });
    }
  }
  return (
    <PageReadyContext.Provider value>
      <MotionConfig reducedMotion="user">
        <Suspense fallback={null}>
          <LocationReader onChange={setLocation} />
        </Suspense>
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
          key={route.count}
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
