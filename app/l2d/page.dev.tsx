import type { Metadata } from "next";
import { L2D_OPTIONS } from "@/config/l2d";
import L2dViewer from "./l2d-viewer";
import { startingToggles } from "@/lib/l2d/model";

export const metadata: Metadata = {
  title: "/yuki/l2d",
  description: "A test page for the site's Live2D character.",
  robots: { index: false, follow: false },
};

/**
 * /l2d: tries out the Live2D model before it becomes the site's mascot. Only in
 * `next dev`: production builds skip .dev files (pageExtensions in next.config.ts).
 */
export default function L2dPage() {
  return <L2dViewer initial={startingToggles(L2D_OPTIONS)} />;
}
