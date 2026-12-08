"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

export type PendingLink = {
  href: string;
  target: string;
  displayUrl: string;
};

const loadDialog = () => import("./external-link-dialog");
// The dialog pulls in Radix and Motion; keep them out of the first load and fetch them once the page is idle.
const ExternalLinkDialog = dynamic(loadDialog, { ssr: false });

export default function ExternalLinkConfirmation() {
  const [pendingLink, setPendingLink] = useState<PendingLink | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const handleExternalLink = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest<HTMLAnchorElement>("a[href]");
      if (
        !anchor ||
        anchor.hasAttribute("download") ||
        anchor.dataset.skipExternalConfirmation === "true"
      )
        return;
      const destination = new URL(anchor.href, window.location.href);
      if (
        !["http:", "https:"].includes(destination.protocol) ||
        destination.origin === window.location.origin
      )
        return;
      event.preventDefault();
      setMounted(true);
      setPendingLink({
        href: destination.href,
        target: anchor.target,
        displayUrl: destination.href.replace(/^https?:\/\//, ""),
      });
    };
    document.addEventListener("click", handleExternalLink);
    return () => document.removeEventListener("click", handleExternalLink);
  }, []);

  useEffect(() => {
    // Warm the chunk after load so the first external click opens without a network wait.
    const warm = () => void loadDialog();
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(warm, { timeout: 5000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(warm, 3000);
    return () => clearTimeout(id);
  }, []);

  const continueToDestination = () => {
    if (!pendingLink) return;
    const { href, target } = pendingLink;
    setPendingLink(null);
    if (target === "_blank") {
      window.open(href, "_blank", "noopener,noreferrer");
    } else {
      window.location.assign(href);
    }
  };

  if (!mounted) return null;
  return (
    <ExternalLinkDialog
      pendingLink={pendingLink}
      onCancel={() => setPendingLink(null)}
      onContinue={continueToDestination}
    />
  );
}
