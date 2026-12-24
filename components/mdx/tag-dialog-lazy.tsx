"use client";

import dynamic from "next/dynamic";

/*
 * TagDialogContent (tag-dialog.tsx), loaded when a tag's dialog first opens.
 * It brings Floating UI for the desktop popup, none of which the page needs
 * to show the tags themselves. Once the page is idle it is fetched ahead, so
 * the first open is usually instant (not on Data Saver or 2G/3G links).
 */
const load = () => import("./tag-dialog");

export const TagDialogContent = dynamic(
  () => load().then((mod) => mod.TagDialogContent),
  { loading: () => null },
);

type NetworkInformation = { saveData?: boolean; effectiveType?: string };

if (typeof window !== "undefined") {
  const connection = (
    navigator as Navigator & { connection?: NetworkInformation }
  ).connection;
  const slow =
    connection?.saveData ||
    (connection?.effectiveType &&
      /(?:^|-)(?:2g|3g)$/.test(connection.effectiveType));
  if (!slow) {
    const prefetch = () => void load().catch(() => undefined);
    const idle = () =>
      "requestIdleCallback" in window
        ? window.requestIdleCallback(prefetch, { timeout: 8000 })
        : setTimeout(prefetch, 3000);
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });
  }
}
