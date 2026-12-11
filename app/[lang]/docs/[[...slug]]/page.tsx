import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
} from "fumadocs-ui/layouts/glass/page";
import defaultMdxComponents, { createRelativeLink } from "fumadocs-ui/mdx";
import { APIPage } from "../../../../components/docs/api-page";
import DocsGithubInfo from "../../../../components/docs/docs-github-info";
import Color from "../../../../components/mdx/color";
import Flag from "../../../../components/mdx/flag";
import Location from "../../../../components/mdx/location";
import Time from "../../../../components/mdx/time";
import { source } from "../../../lib/docs-source";
import { docsHome, i18n } from "../../../lib/i18n";

type Props = { params: Promise<{ lang: string; slug?: string[] }> };
export default async function DocumentationPage({ params }: Props) {
  const { lang, slug } = await params;
  const page = source.getPage(slug, lang);
  if (!page) notFound();

  if (page.data.type === "openapi") {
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
  return (
    <DocsPage toc={page.data.toc} full={page.data.full}>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <DocsBody>
        <MDX
          components={{
            ...defaultMdxComponents,
            a: createRelativeLink(source, page),
            GithubInfo: DocsGithubInfo,
            Color,
            Flag,
            Location,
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
