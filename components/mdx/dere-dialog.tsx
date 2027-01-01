"use client";

import type { ReactNode } from "react";
import { DERES, type DereType } from "./deres";
import TermDialog from "./term-dialog";

/** The heart and the type's name as a button that opens what it means. */
export default function DereDialog({
  type,
  graphic,
  children,
}: {
  type: DereType;
  graphic: ReactNode;
  children: ReactNode;
}) {
  const { name, origin, summary, source, colors } = DERES[type];
  return (
    <TermDialog
      link={{ "data-dere-link": type }}
      graphic={graphic}
      name={name}
      aka={origin}
      summary={summary}
      note={{
        en: "Dere types are character tropes from anime and manga, so they're loose, and one character can be a mix.",
        th: "ประเภทเดเระเป็นแนวตัวละครจากอนิเมะและมังงะ นิยามจึงไม่ตายตัว และตัวละครหนึ่งเป็นหลายแบบผสมกันได้",
      }}
      credit={source}
      colors={colors}
    >
      {children}
    </TermDialog>
  );
}
