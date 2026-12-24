"use client";

import { useEffect, useState, type ComponentType } from "react";
import { whenIdle } from "../../lib/network";

/**
 * Vercel Analytics and Speed Insights. Their code (and the scripts they add)
 * loads once the page has finished loading and gone idle, so it never takes
 * bandwidth from the page itself. Speed Insights still reads the page's
 * earlier timings, which the browser buffers.
 */
export default function DeferredAnalytics() {
  const [parts, setParts] = useState<ComponentType[]>([]);
  useEffect(() => {
    let mounted = true;
    const cancel = whenIdle(() => {
      Promise.all([
        import("@vercel/analytics/next").then((mod) => mod.Analytics),
        import("@vercel/speed-insights/next").then((mod) => mod.SpeedInsights),
      ]).then(
        (loaded) => {
          if (mounted) setParts(loaded as ComponentType[]);
        },
        // Blocked or offline: the page works the same without them.
        () => undefined,
      );
    });
    return () => {
      mounted = false;
      cancel();
    };
  }, []);
  return parts.map((Part, index) => <Part key={index} />);
}
