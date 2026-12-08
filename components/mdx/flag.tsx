/** Stripe colors (top to bottom) and the pronouns.page entry each flag opens. */
export const FLAGS = {
  nonbinary: {
    label: "Nonbinary flag",
    // pronouns.page uses the hash as the terminology search, opening that term.
    href: "https://en.pronouns.page/terminology#nonbinary",
    stripes: ["#fcf434", "#ffffff", "#9c59d1", "#2c2c2c"],
  },
  genderfluid: {
    label: "Genderfluid flag",
    href: "https://en.pronouns.page/terminology#genderfluid",
    stripes: ["#ff76a4", "#ffffff", "#c011d7", "#000000", "#2f3cbe"],
  },
} as const;

type FlagName = keyof typeof FLAGS;

const isFlagName = (name: string): name is FlagName =>
  Object.hasOwn(FLAGS, name);

/**
 * A small inline flag for markdown: `<Flag nonbinary />`, `<Flag genderfluid />`,
 * or `<Flag name="nonbinary" />`. Sized to the text around it; clicking it
 * opens the identity's pronouns.page entry in a new tab.
 */
export default function Flag({
  name,
  ...flags
}: { name?: string } & Record<string, unknown>) {
  const key =
    name && isFlagName(name)
      ? name
      : Object.keys(flags).find(
          (flag): flag is FlagName => flags[flag] === true && isFlagName(flag),
        );
  if (!key) return null;
  const { label, href, stripes } = FLAGS[key];
  const height = 12;
  const stripe = height / stripes.length;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={`${label} on pronouns.page`}
      title={`${label} on pronouns.page`}
      data-flag-link={key}
      // The bio underlines links; a flag shouldn't get one.
      style={{ textDecoration: "none" }}
    >
      <svg
        aria-hidden="true"
        viewBox={`0 0 18 ${height}`}
        data-flag={key}
        style={{
          display: "inline-block",
          width: "1.35em",
          height: "0.9em",
          verticalAlign: "-0.1em",
          borderRadius: "2px",
          // The dark stripes would vanish into the black page without an edge.
          outline:
            "1px solid color-mix(in srgb, currentColor 25%, transparent)",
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
    </a>
  );
}
