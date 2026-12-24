"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { preload } from "react-dom";
import { requestWidget } from "../../lib/widget-request";

const PORTFOLIO_ROUTES = [
  "/",
  "/?tab=profile",
  "/?tab=dev",
  "/?tab=more",
  "/docs",
] as const;

const GITHUB_STATUS = "/api/status/github";

type NetworkInformation = { saveData?: boolean; effectiveType?: string };

/**
 * Data Saver on, or a 2G/3G-class link: warming every tab would compete with
 * the page the visitor is actually waiting for, so skip it there.
 */
function onSlowConnection() {
  const connection = (
    navigator as Navigator & { connection?: NetworkInformation }
  ).connection;
  return Boolean(
    connection?.saveData ||
    (connection?.effectiveType &&
      /(?:^|-)(?:2g|3g)$/.test(connection.effectiveType)),
  );
}

/** Warm portfolio routes and widget caches as soon as the site shell mounts. */
export default function PortfolioPreloads() {
  const router = useRouter();

  useEffect(() => {
    if (onSlowConnection()) return;
    const warm = () => {
      for (const href of PORTFOLIO_ROUTES) {
        router.prefetch(href);
      }

      preload(GITHUB_STATUS, { as: "fetch", crossOrigin: "anonymous" });

      void import("../../profile/profile");
      void import("../../developing/developing");

      void requestWidget(GITHUB_STATUS).catch(() => {
        // Developing falls back to its empty showcase when GitHub is unavailable.
      });
    };

    // Run after the current page has loaded and gone idle, so warming never competes with first paint or input.
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(warm, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(warm, 2000);
    return () => clearTimeout(id);
  }, [router]);

  return null;
}
