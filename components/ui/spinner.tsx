import styles from "./spinner.module.css";

type SpinnerProps = {
  /** Size and colour, e.g. "size-8 text-violet-500". */
  className?: string;
  /** Announced to screen readers. Pass null when nearby text already says it. */
  label?: string | null;
};

/** A full circle, clockwise from the top. */
const RING = "M12 1a11 11 0 0 1 0 22a11 11 0 0 1 0-22";

export function Spinner({
  className = "size-6 text-[#b7b8c2]",
  label = "Loading",
}: SpinnerProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      // Without a size from className, an SVG would fill 300px.
      width={24}
      height={24}
      role={label ? "status" : undefined}
      aria-label={label ?? undefined}
      aria-hidden={label ? undefined : true}
      className={`${styles.spinner} shrink-0 ${className}`}
    >
      {/* 10 dots, drifting backwards */}
      <path d={RING} pathLength={100} className={styles.dots} />
      {/* Quarter arc, sweeping clockwise over the dots */}
      <path d={RING} pathLength={100} className={styles.arc} />
    </svg>
  );
}
