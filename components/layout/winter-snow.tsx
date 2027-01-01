"use client";

import { useSyncExternalStore } from "react";
import { isWinter } from "../../lib/theme/winter";
import { useSiteSettings } from "../settings/site-settings-provider";
import { lazyPanel } from "./lazy-panel";

// Only fetched when it snows, once the page is up.
const { Panel: SnowCanvas } = lazyPanel(() =>
  import("../effects/snow-canvas").then((mod) => mod.default),
);
const subscribe = () => () => {};

/** Winter mode: snow in the main frame, in December unless switched off. */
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
