import type { ReactNode } from "react";
import FlagDialog from "./flag-dialog";
import { IDENTITIES, identityFrom } from "./identities";

type CountryFlag = {
  label: string;
  stripes: readonly string[];
  /** Shapes over the stripes, on an 18 × 12 canvas. */
  overlay?: ReactNode;
};

/**
 * Country flags drawn the same way, for `<Location>`; stripes top
 * to bottom.
 */
export const COUNTRY_FLAGS: Record<string, CountryFlag> = {
  // Red, white, a double-width blue band, white, red.
  thailand: {
    label: "Flag of Thailand",
    stripes: ["#a51931", "#f4f5f8", "#2d2a4a", "#2d2a4a", "#f4f5f8", "#a51931"],
  },
};

export function countryFlagFor(country?: string) {
  const key = country?.trim().toLowerCase();
  return key && Object.hasOwn(COUNTRY_FLAGS, key)
    ? COUNTRY_FLAGS[key]
    : undefined;
}

/** Flags for `<languages>`: the country flags, and ones `<Location>` leaves out. */
export const LANGUAGE_FLAGS: Record<string, CountryFlag> = {
  ...COUNTRY_FLAGS,
  japan: {
    label: "Flag of Japan",
    stripes: ["#ffffff"],
    overlay: <circle cx="9" cy="6" r="3.6" fill="#bc002d" />,
  },
  // Simplified: the red diagonals are centred, not offset.
  "united kingdom": {
    label: "Flag of the United Kingdom",
    stripes: ["#012169"],
    overlay: (
      <>
        <path d="M0 0 18 12M18 0 0 12" stroke="#ffffff" strokeWidth="2.4" />
        <path d="M0 0 18 12M18 0 0 12" stroke="#c8102e" strokeWidth="0.9" />
        <path d="M9 0V12M0 6H18" stroke="#ffffff" strokeWidth="4" />
        <path d="M9 0V12M0 6H18" stroke="#c8102e" strokeWidth="2.4" />
      </>
    ),
  },
};

/** The striped flag itself, sized to the text around it. */
export function FlagGraphic({
  stripes,
  overlay,
  name,
}: {
  stripes: readonly string[];
  overlay?: ReactNode;
  name: string;
}) {
  const height = 12;
  const stripe = height / stripes.length;
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 18 ${height}`}
      data-flag={name}
      style={{
        display: "inline-block",
        width: "1.35em",
        height: "0.9em",
        verticalAlign: "-0.1em",
        borderRadius: "2px",
        // The dark stripes would vanish into the black page without an edge.
        outline: "1px solid color-mix(in srgb, currentColor 25%, transparent)",
        outlineOffset: "-0.5px",
      }}
    >
      {stripes.map((color, index) => (
        <rect
          key={color + index}
          x="0"
          y={index * stripe}
          width="18"
          // Overlap by a hair so no seam shows between stripes.
          height={stripe + 0.05}
          fill={color}
        />
      ))}
      {overlay}
    </svg>
  );
}

/**
 * A small inline flag for markdown: `<Flag nonbinary />`, `<Flag lgbtq />`,
 * or `<Flag name="nonbinary" />`, for any identity in IDENTITIES. Sized to the text around it; clicking it
 * opens a short explanation of the identity, summarized from (and crediting)
 * its pronouns.page entry.
 *
 * With children, the flag and the text open it together:
 * `<Flag nonbinary><color nonbinary>non-binary</color></Flag>`.
 */
export default function Flag({
  name,
  children,
  ...flags
}: { name?: string; children?: ReactNode } & Record<string, unknown>) {
  const key = identityFrom(name, flags);
  if (!key) return null;
  const { stripes } = IDENTITIES[key];
  return (
    <FlagDialog
      identity={key}
      graphic={<FlagGraphic stripes={stripes} name={key} />}
    >
      {children}
    </FlagDialog>
  );
}
