"use client";

import { useSiteSettings } from "../../components/settings/site-settings-provider";
import EnglishProfile from "./en.mdx";
import { profileMdxComponents } from "./mdx-components";
import ThaiProfile from "./th.mdx";

/**
 * /?tab=profile: written in markdown, in views/profile/en.mdx and th.mdx (the
 * one shown follows the site's language).
 */
export default function Profile() {
  const { language, t } = useSiteSettings();
  const Content = language === "th" ? ThaiProfile : EnglishProfile;
  return (
    // Like Home, the page fills the space between the header and the navbar
    // (data-no-scroll pins it there), but it scrolls inside that space.
    <main
      className="h-full overflow-y-auto overscroll-contain"
      aria-label={t("Profile", "โปรไฟล์")}
      data-no-scroll
    >
      {/* Centred in the space while it fits; from the top once it scrolls. */}
      <div className="flex min-h-full flex-col justify-center">
        <div className="mx-auto w-[min(640px,100%)] px-6 py-2">
          <header
            className="vt-text mb-6"
            style={{ viewTransitionName: "page-header" }}
          >
            <h1 className="text-3xl font-medium tracking-tight">
              {t("Profile", "โปรไฟล์")}
            </h1>
          </header>
          <article className="text-sm" data-profile>
            <Content components={profileMdxComponents} />
          </article>
        </div>
      </div>
    </main>
  );
}
