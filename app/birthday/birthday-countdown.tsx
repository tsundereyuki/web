"use client";

import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { IconCake } from "@tabler/icons-react";
import Counter from "../components/ui/counter";
import { getBirthdayCountdown } from "../lib/birthday";
import { useSiteSettings } from "../components/settings/site-settings-provider";

type Countdown = ReturnType<typeof getBirthdayCountdown>;

const units = [
  "years",
  "months",
  "days",
  "hours",
  "minutes",
  "seconds",
] as const;

const SEEN_KEY = "ryn:countdown-entrance-seen";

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

function ConfettiBurst() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      aria-hidden="true"
    >
      {Array.from({ length: 48 }, (_, index) => (
        <span
          key={index}
          className="absolute top-[48%] left-1/2 opacity-0 motion-reduce:hidden"
          style={
            {
              width: index % 3 === 2 ? 10 : 9,
              height: index % 3 === 2 ? 10 : 14,
              borderRadius: index % 3 === 2 ? 999 : 2,
              background: [
                "#f6c7db",
                "#d8c8ff",
                "#ffe7a8",
                "#b9e4f3",
                "#ffffff",
              ][index % 5],
              animation: `birthday-confetti-burst 3.3s ${(index % 8) * 0.035}s cubic-bezier(0.22, 1, 0.36, 1) forwards`,
              "--confetti-x": `${((index * 73) % 181) - 90}vw`,
              "--confetti-mid-x": `${(((index * 73) % 181) - 90) * 0.65}vw`,
              "--confetti-mid-y": `${-(30 + ((index * 41) % 45)) * 0.6}vh`,
              "--confetti-rotate": `${(index % 2 ? 1 : -1) * (360 + ((index * 137) % 720))}deg`,
              "--confetti-mid-rotate": `${(index % 2 ? 1 : -1) * (360 + ((index * 137) % 720)) * 0.45}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

export default function BirthdayCountdown({ wishes }: { wishes?: ReactNode }) {
  const { language, t } = useSiteSettings();
  const unitLabels = {
    years: t("Years", "ปี"),
    months: t("Months", "เดือน"),
    days: t("Days", "วัน"),
    hours: t("Hours", "ชั่วโมง"),
    minutes: t("Minutes", "นาที"),
    seconds: t("Seconds", "วินาที"),
  };
  const [countdown, setCountdown] = useState<Countdown | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const [animateEntrance] = useState(() => !readHasSeenEntrance());
  const previousCountdown = useRef<Countdown | null>(null);

  useEffect(() => {
    markEntranceSeen();
  }, []);

  useEffect(() => {
    let celebrationTimer: number | undefined;
    const update = () => {
      const next = getBirthdayCountdown(Date.now());
      const previous = previousCountdown.current;
      if (
        previous &&
        !previous.isBirthday &&
        next.isBirthday &&
        previous.target === next.target &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        setCelebrating(true);
        celebrationTimer = window.setTimeout(() => setCelebrating(false), 4000);
      }
      previousCountdown.current = next;
      setCountdown(next);
    };
    update();
    const timer = window.setInterval(update, 1_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(celebrationTimer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const dateLabel = countdown
    ? new Intl.DateTimeFormat(
        language === "th" ? "th-TH-u-ca-gregory" : "en-US",
        {
          month: "long",
          day: "numeric",
          year: "numeric",
          timeZone: "Asia/Bangkok",
        },
      ).format(new Date(countdown.target))
    : t("December 31", "31 ธันวาคม");

  return (
    <div className="flex w-full flex-col items-center gap-6">
      {celebrating ? <ConfettiBurst /> : null}
      <header
        className="vt-text-center max-w-xl shrink-0 text-center"
        style={{ viewTransitionName: "page-header" }}
      >
        <p className="mb-2 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <IconCake size={14} stroke={1.75} aria-hidden="true" />
          {countdown ? (
            <time dateTime={new Date(countdown.target).toISOString()}>
              {dateLabel}
            </time>
          ) : (
            dateLabel
          )}
          <span aria-hidden="true">·</span>
          {t("midnight, Bangkok time", "เที่ยงคืน เวลากรุงเทพฯ")}
        </p>
        <h1
          id="birthday-title"
          className="text-3xl font-medium tracking-tight text-balance"
          aria-live="polite"
        >
          {countdown?.isBirthday
            ? t("Happy birthday", "สุขสันต์วันเกิด")
            : t("Until the next birthday", "นับถอยหลังถึงวันเกิด")}
        </h1>
        <p
          className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-pretty text-muted-foreground"
          aria-live="polite"
        >
          {countdown
            ? countdown.isBirthday
              ? t(
                  `${countdown.age} years of small moments. Another year starts today.`,
                  `${countdown.age} ปีของช่วงเวลาเล็ก ๆ อีกปีเริ่มต้นวันนี้`,
                )
              : t(
                  `Counting down to year ${countdown.age}.`,
                  `นับถอยหลังสู่ปีที่ ${countdown.age}`,
                )
            : t("The next year is on its way.", "ปีถัดไปกำลังจะมาถึง")}
        </p>
      </header>
      {/*
        One centred column: the countdown sits open under the heading as the
        page's centrepiece, and the wish box follows at the same width.
      */}
      <div className="flex min-h-0 w-full max-w-xl shrink-0 flex-col gap-8">
        <div
          role="timer"
          aria-label={t(
            "Time until the next birthday",
            "เวลาที่เหลือก่อนวันเกิดครั้งถัดไป",
          )}
          aria-busy={!countdown}
          // A grid of equal columns (the widest label sets the width) with the
          // colons in narrow columns between them, so the numbers sit evenly
          // spaced however wide their labels are.
          className="mx-auto grid w-fit max-w-full items-center gap-x-1 gap-y-2 sm:gap-x-2"
          style={{
            gridTemplateColumns: units
              .map(() => "minmax(0, 1fr)")
              .join(" auto "),
          }}
        >
          {units.map((unit, index) => (
            <Fragment key={unit}>
              <div
                className="flex justify-center text-2xl font-semibold tracking-tight sm:text-5xl"
                style={{ gridRow: 1, gridColumn: index * 2 + 1 }}
              >
                {countdown ? (
                  <Counter
                    value={countdown[unit]}
                    minDigits={2}
                    format={{ useGrouping: false }}
                    direction="down"
                    duration={0.6}
                    bounce={0.15}
                    stagger={0.025}
                    intro={animateEntrance}
                    fontSize="1em"
                    fontWeight={600}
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
        {wishes}
      </div>
    </div>
  );
}
