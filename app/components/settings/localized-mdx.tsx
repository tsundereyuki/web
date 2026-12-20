"use client";

import { inlineMdxComponents } from "@/components/mdx/site-components";
import { PAGE_TEXT, type PageTextId } from "@/content/pages";
import { useSiteSettings } from "./site-settings-provider";

/** A page's text in the visitor's language, from content/pages/<page>/<lang>.mdx. */
export default function LocalizedMdx({
  page,
  initialNow,
}: {
  page: PageTextId;
  /** Server time, so live tags such as the age render the same on both sides. */
  initialNow?: number;
}) {
  const { language } = useSiteSettings();
  const Text = PAGE_TEXT[page][language === "th" ? "th" : "en"];
  return <Text initialNow={initialNow} components={inlineMdxComponents} />;
}
