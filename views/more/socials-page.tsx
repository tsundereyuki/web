"use client";

import {
  ArrowUpRightIcon,
  BrandLastfmIcon,
  BrandMinecraftIcon,
  MailIcon,
} from "@curet/icons";
import Image from "next/image";
import type { SVGProps } from "react";
import { DiscordLogo } from "@/components/logos/discord";
import { GithubLogo } from "@/components/logos/github";
import { InstagramLogo } from "@/components/logos/instagram";
import FitToHeight from "../../components/layout/fit-to-height";
import { useSiteSettings } from "../../components/settings/site-settings-provider";
import usePortfolioStatus from "../../hooks/use-portfolio-status";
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
    // Until the current one arrives from the API (see SocialsView).
    handle: "tsndereyk",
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
    icon: BrandLastfmIcon,
    color: "#d51007",
  },
  {
    name: "Instagram",
    handle: "sweetieyuuki",
    href: "https://instagram.com/sweetieyuuki",
    icon: InstagramIcon,
    color: "#e4405f",
  },
  {
    name: "NameMC",
    handle: "tsundereyuki",
    href: "https://namemc.com/profile/tsundereyuki",
    icon: BrandMinecraftIcon,
    color: "#62b47a",
  },
  {
    name: "NameMC",
    handle: "cuteyuka",
    href: "https://namemc.com/profile/cuteyuka",
    icon: BrandMinecraftIcon,
    color: "#62b47a",
  },
  {
    name: "Email",
    handle: "inquiries@yuki.in.th",
    href: "mailto:inquiries@yuki.in.th",
    icon: MailIcon,
    color: "var(--site-accent)",
  },
] as const;

/** The links page, with a capture of it (public/previews/links.webp) on top
 * and a pink glow around it. */
function LinksPreview({ title, label }: { title: string; label: string }) {
  return (
    <a
      href="https://haunt.gg/rnn"
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className="group block overflow-hidden rounded-xl border border-[#f27db3]/70 glass [box-shadow:0_0_6px_rgb(242_125_179/45%),0_0_24px_rgb(242_125_179/30%)] transition-[background-color,border-color,box-shadow] duration-300 hover:border-[#f27db3] hover:bg-(--glass-hover) hover:[box-shadow:0_0_8px_rgb(242_125_179/65%),0_0_36px_rgb(242_125_179/45%)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <span className="block overflow-hidden border-b">
        <Image
          src="/previews/links.webp"
          alt=""
          width={1200}
          height={514}
          sizes="(min-width: 640px) 36rem, 100vw"
          className="block h-auto w-full transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
        />
      </span>
      <span className="flex items-center gap-3 px-4 py-3">
        <HauntIcon />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{title}</span>
          <span className="block truncate text-xs text-muted-foreground">
            haunt.gg/rnn
          </span>
        </span>
        <ArrowUpRightIcon
          size={16}
          strokeWidth={1.8}
          aria-hidden="true"
          className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        />
      </span>
    </a>
  );
}

/** /?tab=more&page=socials */
export default function SocialsView() {
  const { t } = useSiteSettings();
  // The Discord username as it is now, so a rename shows up by itself.
  const { discord } = usePortfolioStatus();
  const newTab = t("(opens in a new tab)", "(เปิดในแท็บใหม่)");
  return (
    <FitToHeight
      className="flex min-h-0 w-full flex-1 flex-col justify-center"
      contentClassName="flex w-full flex-col items-center"
    >
      <MoreBackLink />
      <h1 id="socials-title" className="sr-only">
        {t("Socials", "โซเชียล")}
      </h1>
      <nav
        aria-labelledby="socials-title"
        // The last card fills its row when it would be alone in it.
        className="grid w-full max-w-xl grid-cols-1 gap-3 sm:grid-cols-2 sm:[&>a:last-child:nth-child(even)]:col-span-2"
      >
        <div className="sm:col-span-2">
          <LinksPreview
            title={t("All my links", "ลิงก์ทั้งหมด")}
            label={`${t("All my links", "ลิงก์ทั้งหมด")} ${newTab}`}
          />
        </div>
        {SOCIAL_LINKS.map(({ name, handle, href, icon, color }) => {
          const username = (name === "Discord" && discord?.username) || handle;
          const external = !href.startsWith("mailto:");
          return (
            <MoreCard
              key={href}
              href={href}
              icon={icon}
              color={color}
              external
              title={name}
              description={username}
              label={`${name}: ${username}${external ? ` ${newTab}` : ""}`}
            />
          );
        })}
      </nav>
    </FitToHeight>
  );
}
