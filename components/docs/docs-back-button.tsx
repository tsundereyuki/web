"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { siteHost } from "@/lib/docs/docs-host";
import { readDocsReturn } from "@/lib/docs/docs-return";

const subscribe = () => () => {};

/**
 * "Back to site", at the top of the docs sidebar (and of the mobile menu
 * drawer). It reads like the sidebar's own links. Not on a docs. address, where
 * the docs are the site; docsHostScript hides the prebuilt one until this runs.
 */
export default function DocsBackButton({ lang = "en" }: { lang?: string }) {
  const href = useSyncExternalStore(
    subscribe,
    () => (siteHost(window.location.host) ? null : readDocsReturn("/")),
    () => "/",
  );
  if (href === null) return null;

  return (
    <Link href={href} className="docs-back-button">
      <span aria-hidden="true">←</span>
      {lang === "th" ? "กลับไปที่เว็บ" : "Back to site"}
    </Link>
  );
}
