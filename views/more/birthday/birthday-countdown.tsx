"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { getBirthdayCountdown } from "../../../lib/more/birthday";
import { useSiteSettings } from "../../../components/settings/site-settings-provider";
import CountdownTimer from "../countdown-timer";

type Countdown = ReturnType<typeof getBirthdayCountdown>;

const units = [
  "years",
  "months",
  "days",
  "hours",
  "minutes",
  "seconds",
] as const;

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
  const { t } = useSiteSettings();
  const [countdown, setCountdown] = useState<Countdown | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const previousCountdown = useRef<Countdown | null>(null);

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

  return (
    <div className="flex w-full flex-col items-center gap-6">
      {celebrating ? <ConfettiBurst /> : null}
      <h1 id="birthday-title" className="sr-only" aria-live="polite">
        {countdown?.isBirthday
          ? t("Happy birthday", "สุขสันต์วันเกิด")
          : t("Until the next birthday", "นับถอยหลังถึงวันเกิด")}
      </h1>
      {/*
        One centred column: the countdown sits open at the top as the
        page's centrepiece, and the wish box follows at the same width.
      */}
      <div className="flex min-h-0 w-full max-w-xl shrink-0 flex-col gap-8">
        <CountdownTimer
          units={units}
          values={countdown}
          label={t("Time until the next birthday", "เวลาที่เหลือก่อนวันเกิดครั้งถัดไป")}
        />
        {wishes}
      </div>
    </div>
  );
}
