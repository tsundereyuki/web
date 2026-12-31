import { useId, type ReactNode } from "react";

/**
 * The frosted glass of every card on Developing, like the navbar's
 * (globals.css), which goes solid for visitors who prefer less transparency.
 */
export const glassCard =
  "rounded-3xl border border-foreground/10 glass [box-shadow:var(--glass-shadow)]";

/** A titled card on Developing, with an optional note beside the title. */
export default function Group({
  id,
  title,
  note,
  busy,
  children,
}: {
  id?: string;
  title: string;
  note?: ReactNode;
  busy?: boolean;
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <section id={id} aria-labelledby={titleId} aria-busy={busy}>
      <div className="flex items-baseline justify-between gap-3 px-4 pt-3.5 pb-2 text-xs text-muted-foreground">
        <h2 id={titleId}>{title}</h2>
        {note ? <span className="tabular-nums">{note}</span> : null}
      </div>
      <div className={glassCard}>{children}</div>
    </section>
  );
}
