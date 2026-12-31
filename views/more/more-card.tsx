"use client";

import { ArrowUpRightIcon, ChevronRightIcon } from "@curet/icons";
import type { ComponentType, CSSProperties, MouseEventHandler } from "react";
import Link from "../../components/layout/intent-link";

// Curet icons take size and strokeWidth; the brand logos take width and height.
// Cards pass all four, so either kind fits.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Icon = ComponentType<any>;

const CARD =
  "group flex items-center gap-3 rounded-xl border glass p-4 transition-colors hover:bg-(--glass-hover) focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

/**
 * One row on the More page: an icon, a name and a line about it. Site pages
 * end in a chevron; links that leave the site end in an outward arrow.
 */
export default function MoreCard({
  href,
  icon: Icon,
  title,
  description,
  external = false,
  label,
  color,
  onClick,
}: {
  href: string;
  icon: Icon;
  title: string;
  description: string;
  external?: boolean;
  /** Accessible name, when it should say more than the title. */
  label?: string;
  /** Brand colour: tints the icon, and its tile with a soft wash of it. */
  color?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}) {
  const body = (
    <>
      <span
        className={
          color
            ? "grid size-9 shrink-0 place-items-center rounded-lg bg-[color-mix(in_oklab,var(--card-brand)_16%,transparent)] text-(--card-brand)"
            : "grid size-9 shrink-0 place-items-center rounded-lg bg-foreground/10 text-foreground"
        }
        style={color ? ({ "--card-brand": color } as CSSProperties) : undefined}
      >
        <Icon
          size={17}
          strokeWidth={1.8}
          width={17}
          height={17}
          aria-hidden="true"
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{title}</span>
        <span className="line-clamp-2 text-xs leading-relaxed wrap-anywhere text-muted-foreground">
          {description}
        </span>
      </span>
      {external ? (
        <ArrowUpRightIcon
          size={16}
          strokeWidth={1.8}
          aria-hidden="true"
          className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        />
      ) : (
        <ChevronRightIcon
          size={16}
          strokeWidth={1.8}
          aria-hidden="true"
          className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
        />
      )}
    </>
  );
  return external ? (
    <a
      href={href}
      target={href.startsWith("mailto:") ? undefined : "_blank"}
      rel="noreferrer"
      aria-label={label}
      className={CARD}
      onClick={onClick}
    >
      {body}
    </a>
  ) : (
    <Link href={href} aria-label={label} className={CARD} onClick={onClick}>
      {body}
    </Link>
  );
}
