import type { Metadata } from "next";
import MdEditor from "./md-editor";

export const metadata: Metadata = {
  title: "/yuki/mdeditor",
  description: "A markdown editor with a live preview of the site's tags.",
  robots: { index: false, follow: false },
};

/** /mdeditor: a plain markdown editor that also renders the site's own tags. */
export default function MdEditorPage() {
  return <MdEditor />;
}
