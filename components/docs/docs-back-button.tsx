"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { siteHref } from "@/lib/docs/docs-host";
import { readDocsReturn } from "@/lib/docs/docs-return";

const subscribe = () => () => {};

/**
 * "Back to site", at the top of the docs sidebar (and of the mobile menu
 * drawer). It reads like the sidebar's own links.
 */
export default function DocsBackButton({ lang = "en" }: { lang?: string }) {
  const href = useSyncExternalStore(
    subscribe,
    () => siteHref(readDocsReturn("/"), window.location),
    () => "/",
  );

  return (
    <Link href={href} className="docs-back-button">
      <span aria-hidden="true">←</span>
      {lang === "th" ? "กลับไปที่เว็บ" : "Back to site"}
    </Link>
  );
}
