import type { TableOfContents } from "fumadocs-core/toc";
import type { Metadata } from "next";
import type { ComponentProps } from "react";
import { notFound } from "next/navigation";
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
} from "fumadocs-ui/layouts/docs/page";
import defaultMdxComponents from "fumadocs-ui/mdx";
import { APIPage } from "../../../../components/docs/api-page";
import DocsGithubInfo from "../../../../components/docs/docs-github-info";
import DocsLink from "../../../../components/docs/docs-link";
import Color from "../../../../components/mdx/color";
import Dere from "../../../../components/mdx/dere";
import Flag from "../../../../components/mdx/flag";
import { Languages, Proglang } from "../../../../components/mdx/known-list";
import Lgbtq from "../../../../components/mdx/lgbtq";
import Game from "../../../../components/mdx/game";
import Location from "../../../../components/mdx/location";
import Time from "../../../../components/mdx/time";
import { resolveDocsHref } from "../../../../lib/docs/docs-links";
import { source } from "../../../../lib/docs/docs-source";
import { docsHome, i18n } from "../../../../lib/i18n/i18n";

type Props = { params: Promise<{ lang: string; slug?: string[] }> };
export default async function DocumentationPage({ params }: Props) {
  const { lang, slug } = await params;
  const page = source.getPage(slug, lang);
  if (!page) notFound();

  if (page.type === "openapi") {
    return (
      <DocsPage toc={page.data.toc} full>
        <DocsTitle>{page.data.title}</DocsTitle>
        <DocsDescription>{page.data.description}</DocsDescription>
        <DocsBody>
          <APIPage {...page.data.getOpenAPIPageProps()} />
        </DocsBody>
      </DocsPage>
    );
  }

  const MDX = page.data.body;
  // Depending on the fumadocs-mdx build, the table of contents is either on
  // the page already or comes from load() with the compiled content.
  const data = page.data as typeof page.data & {
    toc?: TableOfContents;
    load?: () => Promise<{ toc: TableOfContents }>;
  };
  const toc = data.toc ?? (await data.load?.())?.toc ?? [];
  return (
    <DocsPage toc={toc} full={page.data.full}>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <DocsBody>
        <MDX
          components={{
            ...defaultMdxComponents,
            a: ({ href, ...props }: ComponentProps<"a">) => (
              <DocsLink
                href={href && resolveDocsHref(source, page, href)}
                {...props}
              />
            ),
            GithubInfo: DocsGithubInfo,
            Color,
            Dere,
            Flag,
            Game,
            Languages,
            Lgbtq,
            Location,
            Proglang,
            Time,
          }}
        />
      </DocsBody>
    </DocsPage>
  );
}
export function generateStaticParams() {
  return source.generateParams("slug", "lang");
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  const page = source.getPage(slug, lang);
  if (!page) notFound();
  const path = (language: string) =>
    `${docsHome(language)}${page.slugs.length ? `/${page.slugs.join("/")}` : ""}`;
  return {
    title: `${page.data.title} — Rynnie Docs`,
    description: page.data.description,
    alternates: {
      canonical: path(lang),
      languages: Object.fromEntries(
        i18n.languages.map((language) => [language, path(language)]),
      ),
    },
  };
}
