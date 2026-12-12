import type { Metadata } from "next";
import { generatePageMetadata } from "../lib/og/metadata";
import { SITE_URL } from "../lib/og/resolver";
import { findMorePage, MORE_PATH, morePageHref } from "../lib/more-pages";
import AskView from "./ask/ask-page";
import BirthdayView from "./birthday/birthday-page";
import MoreHub from "./hub";
import MoreTransition from "./more-transition";
import SocialsView from "./socials-page";

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

const VIEWS = { birthday: BirthdayView, ask: AskView, socials: SocialsView };

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const metadata = await generatePageMetadata(MORE_PATH);
  const page = findMorePage((await searchParams).page);
  if (!page) return metadata;
  // Each view keeps its own title, description and canonical ?page address.
  const title = `/yuki/${page.id}`;
  const url = new URL(morePageHref(page.id), SITE_URL).href;
  return {
    ...metadata,
    title,
    description: page.meta,
    alternates: { canonical: url },
    openGraph: { ...metadata.openGraph, title, description: page.meta, url },
    twitter: { ...metadata.twitter, title, description: page.meta },
  };
}

/** /more, or one of its views: /more?page=birthday, ?page=ask, ?page=socials. */
export default async function MorePage({ searchParams }: Props) {
  const page = findMorePage((await searchParams).page);
  const View = page ? VIEWS[page.id] : MoreHub;
  return (
    <main
      data-no-scroll
      // Developing's column width and heading style, centred on the screen.
      className="mx-auto flex h-full w-[min(1100px,calc(100%-40px))] flex-col overflow-hidden"
    >
      <MoreTransition page={page?.id}>
        <View />
      </MoreTransition>
    </main>
  );
}
