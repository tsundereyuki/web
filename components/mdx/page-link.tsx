"use client";

import type { ComponentType, ReactNode } from "react";
import {
  BookIcon,
  CakeIcon,
  CodeIcon,
  ConfettiIcon,
  GridIcon,
  HomeIcon,
  MailIcon,
  NotebookIcon,
  UserIcon,
  UsersIcon,
  type IconProps,
} from "@curet/icons";
import IntentLink from "@/components/layout/intent-link";
import { useOptionalSiteSettings } from "@/components/settings/site-settings-provider";
import { docsHome } from "@/lib/i18n/i18n";
import { morePageHref, MORE_HREF } from "@/lib/more/more-pages";
import { tabHref } from "@/lib/tabs";

type Text = { en: string; th: string };
type Language = "en" | "th";

const solid = (Icon: ComponentType<IconProps>) =>
  function SolidIcon(props: IconProps) {
    return <Icon variant="solid" {...props} />;
  };

/**
 * Every page `<page>` can link to, with the icon the navbar or the More page
 * shows for it. Add one here and the tag picks it up.
 */
export const PAGES: Record<
  string,
  {
    name: Text;
    href: string | ((language: Language) => string);
    icon: ComponentType<IconProps>;
  }
> = {
  home: {
    name: { en: "Home", th: "หน้าแรก" },
    href: "/",
    icon: solid(HomeIcon),
  },
  profile: {
    name: { en: "Profile", th: "โปรไฟล์" },
    href: tabHref("profile"),
    icon: UserIcon,
  },
  dev: {
    name: { en: "Developing", th: "งานพัฒนา" },
    href: tabHref("dev"),
    icon: CodeIcon,
  },
  blog: { name: { en: "Blog", th: "บล็อก" }, href: "/blog", icon: NotebookIcon },
  more: {
    name: { en: "More", th: "เพิ่มเติม" },
    href: MORE_HREF,
    icon: solid(GridIcon),
  },
  newyear: {
    name: { en: "New Year", th: "ปีใหม่" },
    href: morePageHref("newyear"),
    icon: ConfettiIcon,
  },
  birthday: {
    name: { en: "Birthday", th: "วันเกิด" },
    href: morePageHref("birthday"),
    icon: CakeIcon,
  },
  ask: {
    name: { en: "Ask", th: "ถามเรา" },
    href: morePageHref("ask"),
    icon: solid(MailIcon),
  },
  socials: {
    name: { en: "Socials", th: "โซเชียล" },
    href: morePageHref("socials"),
    icon: UsersIcon,
  },
  docs: {
    name: { en: "Docs", th: "เอกสาร" },
    href: (language) => docsHome(language),
    icon: BookIcon,
  },
};

/** The page a tag names: `name="dev"`, or a bare prop like `dev`. */
function pageFrom(name: string | undefined, props: Record<string, unknown>) {
  const key =
    name?.trim().toLowerCase() ??
    Object.keys(props).find((prop) => props[prop] === true);
  return key && Object.hasOwn(PAGES, key) ? key : undefined;
}

/**
 * `<page dev />`, `<page name="blog" />`: a link to one of the site's pages,
 * with its icon. With text, the text replaces the page's name:
 * `<page dev>my projects</page>`.
 */
export default function PageLink({
  name,
  children,
  ...props
}: { name?: string; children?: ReactNode } & Record<string, unknown>) {
  const settings = useOptionalSiteSettings();
  const language: Language = settings?.language === "th" ? "th" : "en";
  const key = pageFrom(name, props);
  if (!key) return null;
  const page = PAGES[key];
  const Icon = page.icon;
  const href =
    typeof page.href === "function" ? page.href(language) : page.href;
  return (
    <IntentLink
      href={href}
      data-page-link={key}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.3em",
        verticalAlign: "bottom",
      }}
    >
      <Icon size="1em" strokeWidth={1.9} aria-hidden />
      <span data-tag-text="">
        {children ?? page.name[language].toLowerCase()}
      </span>
    </IntentLink>
  );
}
