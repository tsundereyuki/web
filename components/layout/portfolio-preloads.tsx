"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { preload } from "react-dom";
import { onSlowConnection, whenIdle } from "../../lib/network";
import { requestWidget } from "../../lib/github/widget-request";

const PORTFOLIO_ROUTES = [
  "/",
  "/?tab=profile",
  "/?tab=dev",
  "/?tab=more",
  "/docs",
] as const;

const GITHUB_STATUS = "/api/status/github";

/** Warm portfolio routes and widget caches as soon as the site shell mounts. */
export default function PortfolioPreloads() {
  const router = useRouter();

  useEffect(() => {
    // Warming every tab would compete with the page the visitor is waiting for.
    if (onSlowConnection()) return;
    const warm = () => {
      for (const href of PORTFOLIO_ROUTES) {
        router.prefetch(href);
      }

      preload(GITHUB_STATUS, { as: "fetch", crossOrigin: "anonymous" });

      // The tabs' own chunks (profile-tab, developing-tab), which
      // the route prefetch doesn't bring along.
      for (const load of [
        () => import("../../views/profile/profile"),
        () => import("../../views/developing/developing"),
      ])
        load().catch(() => undefined);

      void requestWidget(GITHUB_STATUS).catch(() => {
        // Developing falls back to its empty showcase when GitHub is unavailable.
      });
    };

    // After the current page has loaded and gone idle, so warming never
    // competes with first paint or input.
    return whenIdle(warm);
  }, [router]);

  return null;
}
