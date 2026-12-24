"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import { isWinter } from "../../lib/winter";
import { useSiteSettings } from "../settings/site-settings-provider";

// Only fetched when it snows.
const SnowCanvas = dynamic(() => import("../effects/snow-canvas"), {
  ssr: false,
});
const subscribe = () => () => {};

/** Winter mode: snow in the main frame, in December or when switched on. */
export default function WinterSnow() {
  const { winter } = useSiteSettings();
  // The month is the visitor's, so it is only known in the browser.
  const snowing = useSyncExternalStore(
    subscribe,
    () => isWinter(winter, new Date()),
    () => false,
  );
  return snowing ? <SnowCanvas /> : null;
}
