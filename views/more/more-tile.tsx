import type { MouseEventHandler, ReactNode } from "react";
import Link from "../../components/layout/intent-link";

/** One page on the More hub: its little object, with the name below left. */
export default function MoreTile({
  href,
  art,
  title,
  description,
  onClick,
  wide,
}: {
  href: string;
  art: ReactNode;
  title: string;
  description: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  /** Spans both columns, a little shorter than the others. */
  wide?: boolean;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`group relative flex flex-col justify-end overflow-hidden rounded-2xl border glass p-3.5 transition-colors hover:bg-(--glass-hover) focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:p-4 ${wide ? "col-span-2 h-32" : "h-44 sm:h-40"}`}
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
