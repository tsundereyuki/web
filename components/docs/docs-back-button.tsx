"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { readDocsReturn } from "@/app/lib/docs-return";

const subscribe = () => () => {};

export default function DocsBackButton() {
  const href = useSyncExternalStore(
    subscribe,
    () => readDocsReturn("/"),
    () => "/",
  );

  return (
    <Link href={href} className="docs-back-button">
      <span aria-hidden="true">←</span>
      Back to site
    </Link>
  );
}
