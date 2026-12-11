"use client";

import { SlidingNumber } from "@animate-ui/react/primitives/texts/sliding-number";
import { useEffect, useState } from "react";
type AgeCalculatorProps = {
  birthDate: Date | string;
  className?: string;
  initialNow?: number;
};
const AGE_UPDATE_INTERVAL = 100;
export function ageText(birthDate: Date | string, now = new Date()) {
  const parsedBirthDate =
    birthDate instanceof Date
      ? new Date(birthDate.getTime())
      : new Date(birthDate);
  if (Number.isNaN(parsedBirthDate.getTime())) return "0.0000000000";
  return calculateAge(parsedBirthDate, now).toFixed(10);
}
function calculateAge(birthDate: Date, now: Date) {
  let years = now.getFullYear() - birthDate.getFullYear();
  let lastBirthday = new Date(birthDate);
  lastBirthday.setFullYear(birthDate.getFullYear() + years);
  if (lastBirthday > now) {
    years -= 1;
    lastBirthday = new Date(birthDate);
    lastBirthday.setFullYear(birthDate.getFullYear() + years);
  }
  const nextBirthday = new Date(lastBirthday);
  nextBirthday.setFullYear(lastBirthday.getFullYear() + 1);
  const progress =
    (now.getTime() - lastBirthday.getTime()) /
    (nextBirthday.getTime() - lastBirthday.getTime());
  return years + progress;
}
/**
 * The age in the bio, shown exact by default ("15.9473561234") and counting
 * up. Clicking it (or Enter/Space) collapses it to whole years ("15") and back.
 *
 * The full number always stays rendered; the toggle animates how much of it is
 * visible, so the decimals slide out from behind the whole years (and the rest
 * of the sentence glides along) instead of the text jumping. Digits are
 * tabular, so the whole years are exactly `ch` wide.
 */
export default function AgeCalculator({
  birthDate,
  className = "",
  initialNow,
}: AgeCalculatorProps) {
  const [age, setAge] = useState(() =>
    ageText(
      birthDate,
      initialNow === undefined ? new Date() : new Date(initialNow),
    ),
  );
  const [exact, setExact] = useState(true);
  useEffect(() => {
    const updateAge = () => {
      const nextAge = ageText(birthDate);
      setAge((currentAge) => (currentAge === nextAge ? currentAge : nextAge));
    };
    updateAge();
    const interval = window.setInterval(updateAge, AGE_UPDATE_INTERVAL);
    return () => window.clearInterval(interval);
  }, [birthDate]);
  const integerAge = age.split(".")[0];
  // Whole years, plus room for the point and ten decimals when open (the
  // point is narrower than a digit, so 11ch just fits them).
  const visibleWidth = `${integerAge.length + (exact ? 11 : 0)}ch`;
  return (
    <button
      type="button"
      className={`age-calculator inline [padding:0] [border:0] [background:none] [color:inherit] [font:inherit] [font-variant-numeric:tabular-nums] [cursor:pointer] [&:focus-visible]:[border-radius:4px] ${className}`.trim()}
      aria-pressed={exact}
      // The rolling digits would be read one by one; read the number instead.
      aria-label={exact ? age : integerAge}
      title={exact ? "Show age in years" : "Show exact age"}
      onClick={() => setExact((value) => !value)}
    >
      <span
        aria-hidden="true"
        className="inline-flex [overflow:clip] [vertical-align:baseline] [white-space:nowrap] [border-bottom:1px_dotted_color-mix(in_srgb,_currentColor_45%,_transparent)] [transition:max-width_0.6s_cubic-bezier(0.65,_0,_0.35,_1)] motion-reduce:[transition:none]"
        style={{ maxWidth: visibleWidth }}
      >
        <SlidingNumber
          number={Number(age)}
          decimalPlaces={10}
          initiallyStable
          style={{ letterSpacing: 0 }}
        />
      </span>
    </button>
  );
}
