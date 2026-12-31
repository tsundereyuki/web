"use client";

import type { ComponentProps } from "react";
import { useSyncExternalStore } from "react";
import Link from "fumadocs-core/link";
import { siteHref } from "@/lib/docs/docs-host";

const subscribe = () => () => {};

/**
 * Links in the docs' text. Those to the site's tabs (/, /?tab=…) leave a
 * docs. address for the site's own domain, where / isn't the docs.
 */
export default function DocsLink({ href, ...props }: ComponentProps<"a">) {
  const toSite = href !== undefined && /^\/(?:[?#]|$)/.test(href);
  const target = useSyncExternalStore(
    subscribe,
    () => (toSite ? siteHref(href, window.location) : href),
    () => href,
  );
  return (
    <Link href={target} {...(toSite ? { external: false } : {})} {...props} />
  );
}
