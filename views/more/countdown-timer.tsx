"use client";

import { Fragment, useEffect, useState, type CSSProperties } from "react";
import Counter from "../../components/ui/counter";
import { useSiteSettings } from "../../components/settings/site-settings-provider";

export type CountdownUnit =
  "years" | "months" | "days" | "hours" | "minutes" | "seconds";

const SEEN_KEY = "ryn:countdown-entrance-seen";

// The widest Poppins digit ("4") at weight 600 is about 0.64em.
export const DIGIT_STYLE: CSSProperties = { minWidth: "0.64em" };

function readHasSeenEntrance() {
  try {
    if (localStorage.getItem(SEEN_KEY) === "1") return true;
    // Migrate the older per-tab flag so the intro does not replay after this change.
    if (sessionStorage.getItem(SEEN_KEY) === "1") {
      localStorage.setItem(SEEN_KEY, "1");
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function markEntranceSeen() {
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    // Storage is optional.
  }
}

/**
 * The rolling numbers of a countdown, shared by Birthday and New Year. Shows
 * dashes until `values` is known, as the time is only read in the browser.
 */
export default function CountdownTimer<Unit extends CountdownUnit>({
  units,
  values,
  label,
}: {
  units: readonly Unit[];
  values: Record<Unit, number> | null;
  label: string;
}) {
  const { t } = useSiteSettings();
  const unitLabels = {
    years: t("Years", "ปี"),
    months: t("Months", "เดือน"),
    days: t("Days", "วัน"),
    hours: t("Hours", "ชั่วโมง"),
    minutes: t("Minutes", "นาที"),
    seconds: t("Seconds", "วินาที"),
  };
  const [animateEntrance] = useState(() => !readHasSeenEntrance());

  useEffect(() => {
    markEntranceSeen();
  }, []);

  return (
    <div
      role="timer"
      aria-label={label}
      aria-busy={!values}
      // A grid of equal columns (the widest label sets the width) with the
      // colons in narrow columns between them, so the numbers sit evenly
      // spaced however wide their labels are.
      className="mx-auto grid w-fit max-w-full items-center gap-x-0 gap-y-2 min-[440px]:gap-x-1 sm:gap-x-2"
      style={{
        gridTemplateColumns: units.map(() => "minmax(0, 1fr)").join(" auto "),
      }}
    >
      {units.map((unit, index) => (
        <Fragment key={unit}>
          <div
            className="flex justify-center text-2xl font-semibold tracking-tight sm:text-5xl"
            style={{ gridRow: 1, gridColumn: index * 2 + 1 }}
          >
            {values ? (
              <Counter
                value={values[unit]}
                minDigits={2}
                format={{ useGrouping: false }}
                direction="down"
                duration={0.6}
                bounce={0.15}
                stagger={0.025}
                intro={animateEntrance}
                fontSize="1em"
                fontWeight={600}
                // Poppins has no tabular figures ("1" is half as wide as
                // "4"), so give every digit the widest digit's width and
                // the numbers stop shifting as they change.
                digitStyle={DIGIT_STYLE}
              />
            ) : (
              <span className="text-muted-foreground" aria-label="Loading">
                --
              </span>
            )}
          </div>
          {index < units.length - 1 && (
            <span
              className="text-2xl font-semibold text-muted-foreground [line-height:1] sm:text-5xl"
              style={{ gridRow: 1, gridColumn: index * 2 + 2 }}
              aria-hidden="true"
            >
              :
            </span>
          )}
          <span
            // Centred on its number; on narrow phones a long label spills evenly
            // into the colon columns either side instead of off to the right.
            className="justify-self-center text-2xs whitespace-nowrap sm:text-xs text-muted-foreground"
            style={{ gridRow: 2, gridColumn: index * 2 + 1 }}
          >
            {unitLabels[unit]}
          </span>
        </Fragment>
      ))}
    </div>
  );
}
