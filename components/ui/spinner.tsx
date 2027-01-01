type SpinnerProps = {
  /** Size and colour, e.g. "size-8 text-violet-500". */
  className?: string;
  /** Announced to screen readers. Pass null when nearby text already says it. */
  label?: string | null;
};

export function Spinner({
  className = "size-6 text-[#b7b8c2]",
  label = "Loading",
}: SpinnerProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      role={label ? "status" : undefined}
      aria-label={label ?? undefined}
      aria-hidden={label ? undefined : true}
      className={`shrink-0 ${className}`}
    >
      {/* 10 dots: zero-length dashes with round caps, drifting backwards */}
      <circle
        cx="12"
        cy="12"
        r="11"
        pathLength={10}
        strokeDasharray="0 1"
        className="origin-center animate-spin opacity-50 [animation-direction:reverse] [animation-duration:12s] motion-reduce:animate-none"
      />
      {/* Quarter arc, sweeping clockwise over the dots */}
      <circle
        cx="12"
        cy="12"
        r="11"
        pathLength={4}
        strokeDasharray="1 3"
        className="origin-center animate-spin [animation-duration:1s] motion-reduce:[animation-duration:3s]"
      />
    </svg>
  );
}
