import type { ReactNode } from "react";
import FlagDialog from "./flag-dialog";
import { IDENTITIES, identityFrom } from "./identities";

/** Country flags drawn the same way, for `<Location>`; stripes top to bottom. */
export const COUNTRY_FLAGS = {
  // Red, white, a double-width blue band, white, red.
  thailand: {
    label: "Flag of Thailand",
    stripes: ["#a51931", "#f4f5f8", "#2d2a4a", "#2d2a4a", "#f4f5f8", "#a51931"],
  },
} as const;

export function countryFlagFor(country?: string) {
  const key = country?.trim().toLowerCase();
  return key && Object.hasOwn(COUNTRY_FLAGS, key)
    ? COUNTRY_FLAGS[key as keyof typeof COUNTRY_FLAGS]
    : undefined;
}

/** The striped flag itself, sized to the text around it. */
export function FlagGraphic({
  stripes,
  name,
}: {
  stripes: readonly string[];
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
