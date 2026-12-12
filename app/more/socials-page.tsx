"use client";

import {
  IconBrandLastfm,
  IconBrandMinecraft,
  IconMail,
} from "@tabler/icons-react";
import Image from "next/image";
import type { SVGProps } from "react";
import { DiscordLogo } from "@/components/logos/discord";
import { GithubLogo } from "@/components/logos/github";
import { InstagramLogo } from "@/components/logos/instagram";
import FitToHeight from "../components/layout/fit-to-height";
import { useSiteSettings } from "../components/settings/site-settings-provider";
import MoreBackLink from "./back-link";
import MoreCard from "./more-card";

type LogoProps = Omit<SVGProps<SVGSVGElement>, "type" | "mode">;
const DiscordIcon = (props: LogoProps) => (
  <DiscordLogo variant="mono" title="" {...props} />
);
const GithubIcon = (props: LogoProps) => (
  <GithubLogo variant="mono" title="" {...props} />
);
const InstagramIcon = (props: LogoProps) => (
  <InstagramLogo variant="mono" title="" {...props} />
);
/** haunt.gg's own favicon (public/logos/haunt.png). */
const HauntIcon = () => (
  <Image src="/logos/haunt.png" alt="" width={18} height={18} aria-hidden />
);

/** Where to find Yuki; these used to sit in the frame's top right corner. */
export const SOCIAL_LINKS = [
  {
    name: "Discord",
    handle: { en: "Message me", th: "ทักมาคุยได้" },
    href: "https://discord.com/users/969088519161139270",
    icon: DiscordIcon,
    color: "#5865f2",
  },
  {
    name: "GitHub",
    handle: "tsundereyuki",
    href: "https://github.com/tsundereyuki",
    icon: GithubIcon,
    color: "var(--foreground)",
  },
  {
    name: "Last.fm",
    handle: "iqrfumi",
    href: "https://www.last.fm/user/iqrfumi",
    icon: IconBrandLastfm,
    color: "#d51007",
  },
  {
    name: "Instagram",
    handle: "hanasaniscute",
    href: "https://instagram.com/hanasaniscute",
    icon: InstagramIcon,
    color: "#e4405f",
  },
  {
    name: "NameMC",
    handle: "Assendancy",
    href: "https://namemc.com/profile/Assendancy",
    icon: IconBrandMinecraft,
    color: "#62b47a",
  },
  {
    name: "Email",
    handle: "inquiries@yuki.in.th",
    href: "mailto:inquiries@yuki.in.th",
    icon: IconMail,
    color: "var(--site-accent)",
  },
] as const;

/** /more?page=socials */
export default function SocialsView() {
  const { t } = useSiteSettings();
  const newTab = t("(opens in a new tab)", "(เปิดในแท็บใหม่)");
  return (
    <FitToHeight
      className="flex min-h-0 w-full flex-1 flex-col justify-center"
      contentClassName="flex w-full flex-col items-center"
    >
      <MoreBackLink />
      <header
        // Same width as the cards, so the heading lines up with their left edge.
        className="vt-text mb-8 w-full max-w-xl shrink-0 text-left"
        style={{ viewTransitionName: "page-header" }}
      >
        <h1
          id="socials-title"
          className="text-3xl font-medium tracking-tight text-balance"
        >
          {t("Socials", "โซเชียล")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-pretty text-muted-foreground">
          {t("Where to find me around the web.", "ช่องทางติดตามเราบนโลกออนไลน์")}
        </p>
      </header>
      <nav
        aria-labelledby="socials-title"
        className="grid w-full max-w-xl gap-3 sm:grid-cols-2"
      >
        <div className="sm:col-span-2">
          <MoreCard
            href="https://haunt.gg/rnn"
            icon={HauntIcon}
            color="#f27db3"
            external
            title={t("All my links", "ลิงก์ทั้งหมด")}
            description="haunt.gg/rnn"
            label={`${t("All my links", "ลิงก์ทั้งหมด")} ${newTab}`}
          />
        </div>
        {SOCIAL_LINKS.map(({ name, handle, href, icon, color }) => {
          const external = !href.startsWith("mailto:");
          return (
            <MoreCard
              key={name}
              href={href}
              icon={icon}
              color={color}
              external
              title={name}
              description={
                typeof handle === "string" ? handle : t(handle.en, handle.th)
              }
              label={external ? `${name} ${newTab}` : name}
            />
          );
        })}
      </nav>
    </FitToHeight>
  );
}
