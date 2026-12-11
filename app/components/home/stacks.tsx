"use client";

import { cloneElement, memo, type ReactElement } from "react";
import Image from "next/image";
import { IconStack2 } from "@tabler/icons-react";
import { NextjsLogo } from "@/components/logos/nextjs";
import { AstroLogo } from "@/components/logos/astro";
import { ReactLogo } from "@/components/logos/react";
import { TailwindcssLogo } from "@/components/logos/tailwindcss";
import { TypescriptLogo } from "@/components/logos/typescript";
import { BunLogo } from "@/components/logos/bun";
import { PythonLogo } from "@/components/logos/python";
import { CloudflareLogo } from "@/components/logos/cloudflare";
import { VercelLogo } from "@/components/logos/vercel";
import { useSiteSettings } from "../settings/site-settings-provider";
import { useTheme } from "../settings/theme-switcher";
// Logos with light and dark versions get an explicit mode (one SVG), set to the
// current theme when rendered, rather than "auto" (both, swapped by the dark:
// variant). With "auto", the docs' stylesheet staying loaded after a visit to
// /docs let its .hidden rule hide one version too, leaving a blank space.
type Tool = {
  name: string;
  href: string;
  color: string;
  logo: ReactElement<{ mode?: "light" | "dark" }>;
};
const tools: Tool[] = [
  {
    name: "Next.js",
    href: "https://nextjs.org",
    color: "var(--foreground)",
    logo: (
      <NextjsLogo
        variant="color"
        mode="dark"
        title=""
        aria-hidden="true"
        focusable={false}
      />
    ),
  },
  {
    name: "Astro",
    href: "https://astro.build",
    color: "#ff5d01",
    logo: (
      <AstroLogo
        variant="color"
        mode="dark"
        title=""
        aria-hidden="true"
        focusable={false}
      />
    ),
  },
  {
    name: "React",
    href: "https://react.dev",
    color: "#61dafb",
    logo: (
      <ReactLogo
        variant="color"
        title=""
        aria-hidden="true"
        focusable={false}
      />
    ),
  },
  {
    name: "Tailwind CSS",
    href: "https://tailwindcss.com",
    color: "#38bdf8",
    logo: (
      <TailwindcssLogo
        variant="color"
        title=""
        aria-hidden="true"
        focusable={false}
      />
    ),
  },
  {
    name: "TypeScript",
    href: "https://www.typescriptlang.org",
    color: "#3178c6",
    logo: (
      <TypescriptLogo
        variant="color"
        title=""
        aria-hidden="true"
        focusable={false}
      />
    ),
  },
  {
    name: "Bun",
    href: "https://bun.sh",
    color: "#f6d7b0",
    logo: (
      <BunLogo
        variant="color"
        mode="light"
        title=""
        aria-hidden="true"
        focusable={false}
      />
    ),
  },
  {
    name: "ElysiaJS",
    href: "https://elysiajs.com",
    color: "#e879f9",
    logo: (
      // Elysia's own mark (from svgl), greys lifted for the dark cards.
      <Image src="/logos/elysiajs.svg" alt="" width={16} height={16} />
    ),
  },
  {
    name: "Python",
    href: "https://www.python.org",
    color: "#ffd343",
    logo: (
      <PythonLogo
        variant="color"
        title=""
        aria-hidden="true"
        focusable={false}
      />
    ),
  },
  {
    name: "Cloudflare",
    href: "https://www.cloudflare.com",
    color: "#f48120",
    logo: (
      <CloudflareLogo
        variant="color"
        title=""
        aria-hidden="true"
        focusable={false}
      />
    ),
  },
  {
    name: "Vercel",
    href: "https://vercel.com",
    color: "var(--foreground)",
    logo: (
      <VercelLogo
        variant="color"
        mode="dark"
        title=""
        aria-hidden="true"
        focusable={false}
      />
    ),
  },
];
function Stacks() {
  const { t } = useSiteSettings();
  const { theme } = useTheme();
  return (
    <section id="developer" aria-labelledby="stacks-title">
      <h2
        id="stacks-title"
        className="mb-3 flex items-center gap-1.5 text-sm font-medium"
      >
        <IconStack2 size={14} stroke={1.75} aria-hidden="true" />
        {t("Most used stack", "สแต็กที่ใช้บ่อย")}
      </h2>
      <ul
        className="flex flex-wrap gap-2"
        aria-label={t("My technology stack", "เทคโนโลยีที่เราใช้")}
      >
        {tools.map((tool) => (
          <li key={tool.name}>
            <a
              href={tool.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 items-center gap-2 rounded-lg border bg-card px-2.5 text-xs text-foreground no-underline transition-colors hover:bg-muted"
            >
              <span
                className="grid size-4 place-items-center [&>img]:size-4 [&>svg]:size-4"
                style={{ color: tool.color }}
                aria-hidden="true"
              >
                {tool.logo.props.mode
                  ? cloneElement(tool.logo, { mode: theme })
                  : tool.logo}
              </span>
              {tool.name}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
export default memo(Stacks);
