"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import type * as PageTree from "fumadocs-core/page-tree";
import { DocsLayout } from "fumadocs-ui/layouts/docs";
import { resolveDocsReturn } from "@/app/lib/docs-return";

const noopSubscribe = () => () => {};

export default function DocsShell({
  tree,
  children,
}: {
  tree: PageTree.Root;
  children: ReactNode;
}) {
  // The referrer never changes during a visit, so there is nothing to subscribe to.
  // The server snapshot keeps hydration on "/" until the browser value is known.
  const backHref = useSyncExternalStore(
    noopSubscribe,
    () => resolveDocsReturn(document.referrer, window.location.origin, "/"),
    () => "/",
  );

  return (
    <DocsLayout
      tree={tree}
      nav={{ title: "Rynnie / Docs", url: "/docs" }}
      themeSwitch={{ enabled: false }}
      links={[
        { text: "← Back", url: backHref, on: "nav" },
        { text: "Website", url: "/", on: "nav" },
        {
          text: "GitHub",
          url: "https://github.com/rnnve/web",
          external: true,
          on: "nav",
        },
      ]}
      containerProps={{ className: "docs-root" }}
    >
      {children}
    </DocsLayout>
  );
}
