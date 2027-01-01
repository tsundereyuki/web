"use client";

import { useEffect, useState } from "react";
import { lazyPanel } from "../../../components/layout/lazy-panel";
import { useSiteSettings } from "../../../components/settings/site-settings-provider";
import Counter from "../../../components/ui/counter";
import { getNewYearCountdown } from "../../../lib/more/newyear";
import CountdownTimer, { DIGIT_STYLE } from "../countdown-timer";

const units = ["days", "hours", "minutes", "seconds"] as const;

const { Panel: Fireworks, warm: warmFireworks } = lazyPanel(() =>
  import("../../../components/effects/fireworks").then((mod) => mod.default),
);

/**
 * The year with the time left in it underneath. At midnight in Bangkok the
 * year rolls over and the fireworks start, and they go on through January 1. With `next` (?next=true) there is no show: it
 * counts to the following year at once.
 */
export default function NewYearCountdown({ next }: { next: boolean }) {
  const { t } = useSiteSettings();
  const [countdown, setCountdown] = useState<ReturnType<
    typeof getNewYearCountdown
  > | null>(null);

  useEffect(() => {
    // Ready before midnight, so a busy network can't hold the show up.
    if (!next) warmFireworks();
    let timer: number | undefined;
    const update = () => {
      window.clearTimeout(timer);
      const now = Date.now();
      setCountdown(getNewYearCountdown(now, next));
      // On the second, so the year turns at midnight and not up to a second on.
      timer = window.setTimeout(update, 1_005 - (now % 1_000));
    };
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [next]);

  const isNewYear = countdown?.isNewYear ?? false;
  const nextYear = countdown ? countdown.year + 1 : null;

  return (
    <div className="flex w-full flex-col items-center gap-8 text-center">
      {isNewYear ? <Fireworks /> : null}
      <div className="flex flex-col items-center gap-3">
        <div className="text-[min(11vw_+_35px,88px)] leading-none font-semibold tracking-tight sm:text-[136px]">
          {countdown ? (
            <Counter
              value={countdown.year}
              format={{ useGrouping: false }}
              direction="up"
              duration={1.4}
              bounce={0.15}
              stagger={0.08}
              intro={false}
              fontSize="1em"
              fontWeight={600}
              digitStyle={DIGIT_STYLE}
            />
          ) : (
            <span className="text-muted-foreground" aria-hidden="true">
              ----
            </span>
          )}
        </div>
        <h1
          aria-live="polite"
          className={
            isNewYear
              ? "text-2xl font-semibold sm:text-4xl"
              : "text-sm text-muted-foreground"
          }
        >
          {isNewYear
            ? t("Happy New Year!", "สวัสดีปีใหม่!")
            : nextYear
              ? t(
                  `Until ${nextYear}, Bangkok time`,
                  `นับถอยหลังสู่ปี ${nextYear} ตามเวลากรุงเทพฯ`,
                )
              : t("Until the New Year", "นับถอยหลังสู่ปีใหม่")}
        </h1>
      </div>
      {isNewYear ? null : (
        <CountdownTimer
          units={units}
          values={countdown}
          label={t("Time until the New Year", "เวลาที่เหลือก่อนปีใหม่")}
        />
      )}
    </div>
  );
}
