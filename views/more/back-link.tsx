import { ChevronLeftIcon } from "@curet/icons";
import Link from "../../components/layout/intent-link";
import { MORE_HREF } from "../../lib/more/more-pages";
import LocalizedText from "../../components/settings/localized-text";

/** A small pill above a More view, leading back to the More hub. */
export default function MoreBackLink() {
  return (
    // Starts at the left edge of the view's column.
    <div className="mx-auto mb-5 flex w-full max-w-xl shrink-0">
      <Link
        href={MORE_HREF}
        className="inline-flex items-center gap-0.5 rounded-full border glass py-1 max-[743px]:min-h-[24px] pr-3 pl-1.5 text-xs text-muted-foreground transition-colors hover:bg-(--glass-hover) hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <ChevronLeftIcon size={14} strokeWidth={2} aria-hidden="true" />
        <LocalizedText en="More" th="เพิ่มเติม" />
      </Link>
    </div>
  );
}
