"use client";

import { useState, useSyncExternalStore } from "react";

/** Yuki's own time, used when `<Time>` names no zone. */
export const DEFAULT_TIME_ZONE = "Asia/Bangkok";

// One clock for every <Time> on the page, ticking on the second.
const listeners = new Set<() => void>();
let clockNow = 0;
let clockTimer: number | undefined;

function tick() {
  clockNow = Date.now();
  listeners.forEach((listener) => listener());
  // Wake just after the next whole second, so the seconds change on time.
  clockTimer = window.setTimeout(tick, 1000 - (clockNow % 1000) + 5);
}

function subscribeClock(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) tick();
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.clearTimeout(clockTimer);
  };
}

function getClock() {
  if (!clockNow) clockNow = Date.now();
  return clockNow;
}

// The server can't know the visitor's moment of hydration: it renders a
// placeholder, and the time fills in as soon as the page is interactive.
const getServerClock = () => null;

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(zone: string) {
  let formatter = formatters.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    formatters.set(zone, formatter);
  }
  return formatter;
}

/** The time in `zone` as two-digit [hours, minutes, seconds] strings. */
export function timeParts(now: number, zone = DEFAULT_TIME_ZONE) {
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = formatterFor(zone);
  } catch {
    // Not a time zone the browser knows: fall back to the default.
    formatter = formatterFor(DEFAULT_TIME_ZONE);
  }
  const parts = formatter.formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    (parts.find((p) => p.type === type)?.value ?? "00").padStart(2, "0");
  return [part("hour"), part("minute"), part("second")] as const;
}

const ROLL = "margin-top 0.5s cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * One digit on a reel of 0..max, rolling up to its new value. Going back to 0
 * (59 → 00) rolls on to a second 0 at the end of the reel, then snaps to the
 * first, so the reel always turns the same way.
 *
 * The reel moves by margin, not transform: a transform would lift the digit
 * out of a surrounding `<color>` gradient, which only paints text that stays
 * in its own layer, and the digit would turn invisible.
 */
function RollingDigit({ value, max = 9 }: { value: number; max?: number }) {
  const [reel, setReel] = useState({ value, index: value, rolling: false });
  if (reel.value !== value) {
    setReel({
      value,
      index: value > reel.value ? value : max + 1,
      rolling: true,
    });
  }
  return (
    // A grid stacks the reel over an invisible digit, which keeps the reel's
    // size and text baseline steady while the reel itself moves.
    <span className="inline-grid h-[1lh] w-[1ch] [overflow:clip]">
      <span className="invisible [grid-area:1/1]">0</span>
      <span
        className="block [grid-area:1/1] motion-reduce:[transition:none]"
        style={{
          marginTop: `calc(${-reel.index} * 1lh)`,
          transition: reel.rolling ? ROLL : "none",
        }}
        onTransitionEnd={() =>
          setReel((current) =>
            current.index > max
              ? { ...current, index: current.value, rolling: false }
              : current,
          )
        }
      >
        {Array.from({ length: max + 2 }, (_, digit) => (
          <span key={digit} className="block">
            {digit % (max + 1)}
          </span>
        ))}
      </span>
    </span>
  );
}

// Visibility, not opacity: opacity would lift the colon into its own layer,
// out of a surrounding <color> gradient, and it would never show. Each half
// holds one value: visibility counts anything between visible and hidden as
// visible, so a visible-to-hidden keyframe pair would never hide the colon.
const BLINK: Keyframe[] = [
  { visibility: "visible" },
  { visibility: "visible", offset: 0.5 },
  { visibility: "hidden", offset: 0.5 },
  { visibility: "hidden" },
];

/**
 * Starts a colon blinking once a second, lit for the first half of each
 * second of the real clock so it stays in step with the digits.
 */
function blinkWithClock(colon: HTMLSpanElement | null) {
  if (!colon || typeof colon.animate !== "function") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const blink = colon.animate(BLINK, {
    duration: 1000,
    iterations: Infinity,
  });
  // The document timeline counts from the same origin as performance.now(),
  // which stays current even when the timeline itself is throttled.
  blink.startTime = performance.now() - (Date.now() % 1000);
  return () => blink.cancel();
}

/** A clock colon; it blinks once a second while the clock runs. */
function Colon({ live }: { live: boolean }) {
  return (
    <span ref={live ? blinkWithClock : undefined} data-time-colon>
      :
    </span>
  );
}

/** Two digits, each on its own reel; `max` is the tens digit's largest value. */
function Digits({ value, max }: { value: string; max: number }) {
  return (
    <>
      <RollingDigit value={Number(value[0])} max={max} />
      <RollingDigit value={Number(value[1])} />
    </>
  );
}

/**
 * The server's stand-in for two digits, before the clock knows the time. Each
 * dash sits in a digit-wide cell, so the real digits take exactly its place
 * and the text after the clock doesn't shift when they arrive.
 */
function Dashes() {
  return (
    <>
      <span className="inline-block w-[1ch] text-center">-</span>
      <span className="inline-block w-[1ch] text-center">-</span>
    </>
  );
}

/**
 * Markdown `<Time>` tag: a live clock, shown as HH:MM:ss in 24-hour time.
 * Clicking it (or Enter/Space) folds the seconds away to HH:MM, and back.
 * `<Time />` shows Yuki's time (Asia/Bangkok); `<Time zone="Asia/Tokyo" />`
 * any IANA time zone. Digits roll as they change, the colons blink each
 * second, and the seconds slide in and out rather than jump.
 *
 * It takes its color from around it, so it works inside `<color>`, gradients
 * included: `<color nonbinary><Time /></color>`. A dotted underline marks
 * it as clickable; `<Time noUnderline />` leaves it off.
 */
export default function Time({
  zone = DEFAULT_TIME_ZONE,
  noUnderline = false,
}: {
  zone?: string;
  /** Drop the dotted underline that marks the time as clickable. */
  noUnderline?: boolean;
}) {
  const now = useSyncExternalStore(subscribeClock, getClock, getServerClock);
  const [seconds, setSeconds] = useState(true);
  const [hours, minutes, secs] =
    now === null ? (["--", "--", "--"] as const) : timeParts(now, zone);
  const shown = seconds ? `${hours}:${minutes}:${secs}` : `${hours}:${minutes}`;
  return (
    <button
      type="button"
      className="time-tag inline [padding:0] [border:0] [background:none] [color:inherit] [font:inherit] [font-variant-numeric:tabular-nums] [cursor:var(--cursor-pointer)] [&:focus-visible]:[border-radius:4px]"
      aria-pressed={seconds}
      // Rolling digits would be read one by one; read the time instead.
      aria-label={now === null ? undefined : shown}
      title={seconds ? "Hide seconds" : "Show seconds"}
      data-time-zone={zone}
      onClick={() => setSeconds((value) => !value)}
    >
      <span
        aria-hidden="true"
        className={`inline-flex [vertical-align:baseline] [white-space:nowrap] ${noUnderline ? "" : "[border-bottom:1px_dotted_color-mix(in_srgb,_currentColor_45%,_transparent)]"}`}
      >
        {now === null ? (
          <>
            <Dashes />
            <Colon live={false} />
            <Dashes />
          </>
        ) : (
          <>
            <Digits value={hours} max={2} />
            <Colon live={now !== null} />
            <Digits value={minutes} max={5} />
          </>
        )}
        {/* The seconds stay rendered; the toggle animates how much shows. */}
        <span
          className="inline-flex [overflow:clip] [transition:max-width_0.6s_cubic-bezier(0.65,_0,_0.35,_1)] motion-reduce:[transition:none]"
          style={{ maxWidth: seconds ? "3ch" : 0 }}
        >
          <Colon live={now !== null} />
          {now === null ? <Dashes /> : <Digits value={secs} max={5} />}
        </span>
      </span>
    </button>
  );
}
