"use client";

import { lazyPanel } from "@/app/components/layout/lazy-panel";
import { onSlowConnection, whenIdle } from "@/app/lib/network";

/*
 * TagDialogContent (tag-dialog.tsx), loaded apart from the page: it brings
 * Floating UI for the desktop popup, which the tags themselves don't need.
 * It is fetched ahead once the page is idle, or, on a slow link, when the
 * visitor reaches for a tag (tagDialogWarmers).
 */
const lazy = lazyPanel(() =>
  import("./tag-dialog").then((mod) => mod.TagDialogContent),
);

export const TagDialogContent = lazy.Panel;
export const tagDialogWarmers = lazy.warmers;

if (typeof window !== "undefined" && !onSlowConnection()) whenIdle(lazy.warm);
