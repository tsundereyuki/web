"use client";

import dynamic from "next/dynamic";

/**
 * Profile, split into its own chunk: the root page renders every tab, and a
 * client-side dynamic import keeps Profile's code (and its MDX) out of the
 * bundle Home ships. It still renders on the server for /?tab=profile.
 */
const ProfileTab = dynamic(() => import("./profile"));

export default ProfileTab;
