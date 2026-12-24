"use client";

import dynamic from "next/dynamic";

/**
 * Developing, split into its own chunk: the root page renders every tab, and a
 * client-side dynamic import keeps Developing's code out of the bundle Home
 * ships. It still renders on the server for /?tab=dev.
 */
const DevelopingTab = dynamic(() => import("./developing"));

export default DevelopingTab;
