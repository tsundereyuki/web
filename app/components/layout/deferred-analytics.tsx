"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

// Vercel Analytics and Speed Insights: their code (and the scripts they add)
// loads once the page has finished loading and gone idle, so it never takes
// bandwidth from the page itself. Speed Insights still reads the page's
// earlier timings, which the browser buffers.
const Analytics = dynamic(
  () => import("@vercel/analytics/next").then((mod) => mod.Analytics),
  { ssr: false },
);
const SpeedInsights = dynamic(
  () => import("@vercel/speed-insights/next").then((mod) => mod.SpeedInsights),
  { ssr: false },
);

export default function DeferredAnalytics() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let idle: ReturnType<typeof setTimeout> | number | undefined;
    const start = () => {
      idle =
        "requestIdleCallback" in window
          ? window.requestIdleCallback(() => setReady(true), { timeout: 5000 })
          : setTimeout(() => setReady(true), 1000);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      if (idle === undefined) return;
      if ("cancelIdleCallback" in window)
        window.cancelIdleCallback(idle as number);
      else clearTimeout(idle);
    };
  }, []);
  if (!ready) return null;
  return (
    <>
      <Analytics />
      <SpeedInsights />
    </>
  );
}
