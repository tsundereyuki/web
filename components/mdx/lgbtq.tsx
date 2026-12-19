import type { ReactNode } from "react";
import Color from "./color";
import { FlagGraphic } from "./flag";
import FlagDialog from "./flag-dialog";
import { IDENTITIES, identityFrom } from "./identities";

/**
 * One markdown tag for any identity: its flag, its name in the flag's colors,
 * and both opening a short explanation from pronouns.page.
 *
 * `<lgbtq />` is the rainbow flag; name another identity with a bare prop or
 * `gender`: `<lgbtq nonbinary />`, `<lgbtq gender="genderfluid" />`. Text
 * inside replaces the shown name (`<lgbtq nonbinary>enby</lgbtq>`), and
 * `direction` and `static` pass to the gradient like on `<color>`.
 * (`<lgbtq>` is renamed to `<Lgbtq>` at compile time; see remark-color-tag.)
 */
export default function Lgbtq({
  gender,
  name,
  direction,
  children,
  ...props
}: {
  gender?: string;
  name?: string;
  direction?: string;
  children?: ReactNode;
} & Record<string, unknown>) {
  const asked = gender ?? name;
  const key = asked
    ? identityFrom(asked, {})
    : (identityFrom(undefined, props) ?? "lgbtq");
  if (!key) return null;
  const { stripes, word } = IDENTITIES[key];
  return (
    <FlagDialog
      identity={key}
      graphic={<FlagGraphic stripes={stripes} name={key} />}
    >
      <Color preset={key} direction={direction} static={props.static === true}>
        {children ?? word}
      </Color>
    </FlagDialog>
  );
}
