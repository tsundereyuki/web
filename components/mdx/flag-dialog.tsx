"use client";

import type { ReactNode } from "react";
import { gradientFor, IDENTITIES, type Identity } from "./identities";
import TermDialog from "./term-dialog";

// Re-exported for the tests and older imports; the table lives in ./identities.
export { IDENTITIES, type Identity };

/**
 * The flag (and its text, when given) as a button that opens a short
 * explanation of the identity, crediting pronouns.page at the bottom.
 */
export default function FlagDialog({
  identity,
  graphic,
  children,
}: {
  identity: Identity;
  graphic: ReactNode;
  children?: ReactNode;
}) {
  const { name, aka, summary, href, stripes } = IDENTITIES[identity];
  return (
    <TermDialog
      link={{ "data-flag-link": identity }}
      graphic={graphic}
      name={name}
      aka={aka}
      summary={summary}
      note={{
        en: "Labels are personal: only the person using one decides what it means for them.",
        th: "คำเรียกเหล่านี้เป็นเรื่องส่วนตัว มีแค่คนที่ใช้คำนั้นที่เป็นคนตัดสินว่ามันหมายถึงอะไรสำหรับตัวเอง",
      }}
      credit={{
        href,
        label: {
          en: "pronouns.page's dictionary of queer terminology",
          th: "พจนานุกรมคำศัพท์ queer ของ pronouns.page",
        },
      }}
      colors={gradientFor(stripes).split(", ")}
    >
      {children}
    </TermDialog>
  );
}
