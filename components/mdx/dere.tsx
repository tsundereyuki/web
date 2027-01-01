import type { ReactNode } from "react";
import Color from "./color";
import DereDialog from "./dere-dialog";
import { DERES, type DereType } from "./deres";
import { termFrom } from "./identities";

/** A heart in the type's two colors, sized to the text around it. */
function HeartGraphic({ type }: { type: DereType }) {
  const [outside, inside] = DERES[type].colors;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 22"
      data-dere={type}
      style={{
        display: "inline-block",
        width: "1em",
        height: "0.92em",
        verticalAlign: "-0.1em",
      }}
    >
      <path d="M12 22C5 16.5 0 12 0 6.6A6.6 6.6 0 0 1 12 2.8Z" fill={outside} />
      <path
        d="M12 22C19 16.5 24 12 24 6.6A6.6 6.6 0 0 0 12 2.8Z"
        fill={inside}
      />
    </svg>
  );
}

/**
 * A dere type from anime: a heart and the type's name in its colors, opening
 * what it means, like `<lgbtq>` does for identities.
 *
 * Name the type with a bare prop or `type`: `<dere tsundere />`,
 * `<dere type="yandere" />`; `<dere />` is deredere. Text inside replaces the
 * shown name (`<dere tsundere>tsun</dere>`), and `direction` and `static` pass
 * to the gradient like on `<color>`.
 * (`<dere>` is renamed to `<Dere>` at compile time; see remark-color-tag.)
 */
export default function Dere({
  type,
  name,
  direction,
  children,
  ...props
}: {
  type?: string;
  name?: string;
  direction?: string;
  children?: ReactNode;
} & Record<string, unknown>) {
  const asked = type ?? name;
  const key = asked
    ? termFrom(DERES, asked, {})
    : (termFrom(DERES, undefined, props) ?? "deredere");
  if (!key) return null;
  return (
    <DereDialog type={key} graphic={<HeartGraphic type={key} />}>
      <Color
        gradient={DERES[key].colors.join(", ")}
        direction={direction}
        static={props.static === true}
      >
        {children ?? key}
      </Color>
    </DereDialog>
  );
}
