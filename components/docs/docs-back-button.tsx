"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { readDocsReturn } from "@/app/lib/docs-return";

const subscribe = () => () => {};

/**
 * "Back to site". In the desktop sidebar it looks like a sidebar link;
 * `floating` is the mobile version, a pill beside Glass's floating search and
 * menu buttons (the mobile menu has no room for extra content).
 */
export default function DocsBackButton({
  floating = false,
}: {
  floating?: boolean;
}) {
  const href = useSyncExternalStore(
    subscribe,
    () => readDocsReturn("/"),
    () => "/",
  );

  return (
    <Link
      href={href}
      className="docs-back-button"
      data-floating={floating || undefined}
    >
      <span aria-hidden="true">←</span>
      Back to site
    </Link>
  );
}
