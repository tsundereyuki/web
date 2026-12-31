import type { MouseEventHandler, ReactNode } from "react";
import Link from "../../components/layout/intent-link";

/** One page on the More hub: its little object, with the name below left. */
export default function MoreTile({
  href,
  art,
  title,
  description,
  onClick,
}: {
  href: string;
  art: ReactNode;
  title: string;
  description: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="group relative flex h-44 flex-col justify-end overflow-hidden rounded-2xl border glass p-3.5 transition-colors hover:bg-(--glass-hover) focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-40 sm:p-4"
    >
      <span className="pointer-events-none absolute top-2.5 right-2.5 h-26 w-28 sm:right-3">
        {art}
      </span>
      <span className="relative text-sm font-semibold">{title}</span>
      <span className="relative text-xs leading-relaxed text-pretty text-muted-foreground">
        {description}
      </span>
    </Link>
  );
}
