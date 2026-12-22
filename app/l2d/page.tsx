import type { Metadata } from "next";
import L2dViewer from "./l2d-viewer";

export const metadata: Metadata = {
  title: "/yuki/l2d",
  description: "A test page for the site's Live2D character.",
  robots: { index: false, follow: false },
};

/** /l2d: tries out the Live2D model before it becomes the site's mascot. */
export default function L2dPage() {
  return <L2dViewer />;
}
