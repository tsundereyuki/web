"use client";

import dynamic from "next/dynamic";

// Small, and what the More tab opens on: worth having ready.
export { default as MoreHub } from "./hub";
export { default as MoreTransition } from "./more-transition";

/*
 * The views inside More, each split into its own chunk. The root page renders
 * every tab, so without these client-side dynamic imports their code would
 * ship with Home. They still render on the server.
 */
export const SocialsView = dynamic(() => import("./socials-page"));
export const AskForm = dynamic(() => import("./ask/ask-form"));
export const NewYearCountdown = dynamic(
  () => import("./newyear/newyear-countdown"),
);
export const BirthdayCountdown = dynamic(
  () => import("./birthday/birthday-countdown"),
);
export const BirthdayWishForm = dynamic(
  () => import("./birthday/birthday-wish-form"),
);
