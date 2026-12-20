type Text = { en: string; th: string };

export type NameEntry = {
  /** The name itself, written as it is used. */
  name: string;
  /** How to read it, when the spelling doesn't say (optional). */
  reading?: string;
  /** Where or by whom it's used (optional). */
  note?: Text;
};

export type NameList = {
  /** The dialog's heading. */
  title: Text;
  names: NameEntry[];
};

/**
 * Name lists for `<names />`. `<names />` shows `default`;
 * `<names list="friends" />` shows another one. Add a list here and the tag
 * picks it up.
 */
export const NAME_LISTS = {
  default: {
    title: { en: "Other names", th: "ชื่ออื่น ๆ" },
    names: [
      { name: "Yuki", note: { en: "Main name", th: "ชื่อหลัก" } },
      { name: "Yuka", note: { en: "Main name", th: "ชื่อหลัก" } },
      { name: "Hana", note: { en: "Main name", th: "ชื่อหลัก" } },
      { name: "Fuyuka", note: { en: "name", th: "ชื่อเรียก" } },
      { name: "Nami", note: { en: "name", th: "ชื่อเรียก" } },
      { name: "Honey", note: { en: "name", th: "ชื่อเรียก" } },
      { name: "Fumi", note: { en: "name", th: "ชื่อเรียก" } },
      { name: "Rinne", note: { en: "name", th: "ชื่อเรียก" } },
      { name: "Yumi", note: { en: "name", th: "ชื่อเรียก" } },
      { name: "Mireni", note: { en: "name", th: "ชื่อเรียก" } },
      { name: "Maple", note: { en: "name", th: "ชื่อเรียก" } },
      { name: "Charlotte", note: { en: "name", th: "ชื่อเรียก" } },
      { name: "Scarlet", note: { en: "name", th: "ชื่อเรียก" } },
      { name: "tsundereyuki", note: { en: "Username", th: "ชื่อผู้ใช้" } },
      { name: "tsndereyk", note: { en: "Username", th: "ชื่อผู้ใช้" } },
    ],
  },
} satisfies Record<string, NameList>;

export type NameListId = keyof typeof NAME_LISTS;
