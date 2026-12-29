import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { RootProvider } from "fumadocs-ui/provider/next";
import { i18nProvider } from "fumadocs-ui/i18n";
import DocsShell from "../../../components/docs/docs-shell";
import { source } from "../../../lib/docs/docs-source";
import { translations } from "../../../lib/docs/docs-translations";
import { i18n } from "../../../lib/i18n/i18n";
import "./docs.css";

// Only the docs languages are routes; /xx/docs for anything else is a 404.
export const dynamicParams = false;
export function generateStaticParams() {
  return i18n.languages.map((lang) => ({ lang }));
}

export default async function DocumentationLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!(i18n.languages as readonly string[]).includes(lang)) notFound();
  return (
    // The language list in the provider turns on the docs' language switcher.
    <RootProvider
      theme={{ enabled: false }}
      i18n={i18nProvider(translations, lang)}
    >
      <DocsShell tree={source.getPageTree(lang)} lang={lang}>
        {children}
      </DocsShell>
    </RootProvider>
  );
}
