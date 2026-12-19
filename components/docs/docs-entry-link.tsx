"use client";

import type { ComponentProps, ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { rememberDocsReturn } from "@/app/lib/docs-return";
import { docsHome } from "@/app/lib/i18n";
import { useOptionalSiteSettings } from "@/app/components/settings/site-settings-provider";

export default function DocsEntryLink({
  children,
  onClick,
  ...props
}: Omit<ComponentProps<typeof Link>, "href"> & { children: ReactNode }) {
  const pathname = usePathname();
  // The docs in the site's language: /docs, or /th/docs.
  const language = useOptionalSiteSettings()?.language ?? "en";
  return (
    <Link
      href={docsHome(language)}
      {...props}
      onClick={(event) => {
        rememberDocsReturn(`${pathname}${window.location.search}`);
        onClick?.(event);
      }}
    >
      {children}
    </Link>
  );
}
