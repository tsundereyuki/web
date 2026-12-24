"use client";

import dynamic from "next/dynamic";

/*
 * The More tab's client components, each split into its own chunk. The root
 * page renders every tab, so without these client-side dynamic imports their
 * code would ship with Home. They still render on the server.
 */
export const MoreHub = dynamic(() => import("./hub"));
export const SocialsView = dynamic(() => import("./socials-page"));
export const MoreTransition = dynamic(() => import("./more-transition"));
export const AskForm = dynamic(() => import("./ask/ask-form"));
export const BirthdayCountdown = dynamic(
  () => import("./birthday/birthday-countdown"),
);
export const BirthdayWishForm = dynamic(
  () => import("./birthday/birthday-wish-form"),
);
