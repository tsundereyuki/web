"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { preload } from "react-dom";
import { requestWidget } from "../../lib/widget-request";

const PORTFOLIO_ROUTES = [
  "/",
  "/developing",
  "/birthday",
  "/ask",
  "/docs",
] as const;

const GITHUB_STATUS = "/api/status/github";

/** Warm portfolio routes and widget caches as soon as the site shell mounts. */
export default function PortfolioPreloads() {
  const router = useRouter();

  useEffect(() => {
    for (const href of PORTFOLIO_ROUTES) {
      router.prefetch(href);
    }

    preload(GITHUB_STATUS, { as: "fetch", crossOrigin: "anonymous" });

    void import("../../developing/developing");

    void requestWidget(GITHUB_STATUS).catch(() => {
      // Developing falls back to its empty showcase when GitHub is unavailable.
    });
  }, [router]);

  return null;
}
