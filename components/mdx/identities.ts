type Text = { en: string; th: string };

export type IdentityInfo = {
  /** The dialog's heading. */
  name: Text;
  /** Shown by `<lgbtq>` when it has no text of its own. */
  word: string;
  aka: Text | null;
  /** Summarized in our own words from the pronouns.page entry at `href`. */
  summary: Text;
  /** The identity's pronouns.page entry, linked in the credit. */
  href: string;
  /** Flag stripe colors, top to bottom. */
  stripes: readonly string[];
};

const entry = (term: string) => `https://en.pronouns.page/terminology#${term}`;

const NONBINARY = {
  name: { en: "Non-binary", th: "นอนไบนารี (Non-binary)" },
  word: "non-binary",
  aka: { en: "Also: nonbinary, enby", th: "หรือเรียกว่า nonbinary, enby" },
  summary: {
    en: "Non-binary describes genders outside the man–woman binary: someone who isn't only, strictly or entirely a man or a woman. It's both a gender of its own and an umbrella for many others.",
    th: "นอนไบนารีหมายถึงเพศที่อยู่นอกกรอบชาย–หญิง คือคนที่ไม่ได้เป็นชายหรือหญิงเพียงอย่างเดียว อย่างเคร่งครัด หรือทั้งหมด ใช้ได้ทั้งในฐานะเพศหนึ่งโดยตัวเอง และเป็นคำร่มที่ครอบคลุมเพศอื่นอีกมากมาย",
  },
  href: entry("nonbinary"),
  stripes: ["#fcf434", "#ffffff", "#9c59d1", "#2c2c2c"],
} as const satisfies IdentityInfo;

/**
 * Every identity a flag, a `<color>` preset and `<lgbtq>` know, from
 * pronouns.page's dictionary of queer terminology. Add one here and all three
 * pick it up.
 */
export const IDENTITIES = {
  lgbtq: {
    name: { en: "LGBTQ+", th: "แอลจีบีทีคิวพลัส (LGBTQ+)" },
    word: "lgbtq+",
    aka: {
      en: "Also: LGBT+, LGBTQIA+, LGBTQIAP+",
      th: "หรือเรียกว่า LGBT+, LGBTQIA+, LGBTQIAP+",
    },
    summary: {
      en: "LGBTQ+ stands for lesbian, gay, bisexual and transgender, plus queer, with the + (and longer forms like LGBTQIA+) making room for intersex, asexual, aromantic, agender, pansexual and many more. It's the most common name for the whole community of people who aren't cisgender, heterosexual or allosexual.",
      th: "LGBTQ+ ย่อมาจากเลสเบี้ยน เกย์ ไบเซ็กชวล และคนข้ามเพศ (ทรานส์เจนเดอร์) รวมถึงเควียร์ ส่วนเครื่องหมาย + (และรูปที่ยาวขึ้นอย่าง LGBTQIA+) เปิดที่ให้อินเตอร์เซ็กซ์ เอเซ็กชวล อะโรแมนติก เอเจนเดอร์ แพนเซ็กชวล และอีกมากมาย เป็นชื่อที่ใช้กันมากที่สุดสำหรับทั้งชุมชนของคนที่ไม่ใช่ซิสเจนเดอร์ ไม่ใช่ชายรักหญิง หรือไม่ใช่อัลโลเซ็กชวล",
    },
    href: entry("lgbtq"),
    // The six-stripe rainbow flag.
    stripes: ["#e40303", "#ff8c00", "#ffed00", "#008026", "#24408e", "#732982"],
  },
  nonbinary: NONBINARY,
  // The same identity by its short name.
  enby: { ...NONBINARY, word: "enby" },
  genderfluid: {
    name: { en: "Genderfluid", th: "เจนเดอร์ฟลูอิด (Genderfluid)" },
    word: "genderfluid",
    aka: null,
    summary: {
      en: "Genderfluid is a gender identity that shifts over time. The changes can come at random, follow a pattern, or depend on the situation, and the word doesn't say which genders someone moves between.",
      th: "เจนเดอร์ฟลูอิดคืออัตลักษณ์ทางเพศที่เปลี่ยนไปตามเวลา การเปลี่ยนอาจเกิดขึ้นแบบสุ่ม เป็นรูปแบบ หรือขึ้นกับสถานการณ์ และคำนี้ไม่ได้บอกว่าเปลี่ยนไปมาระหว่างเพศใดบ้าง",
    },
    href: entry("genderfluid"),
    stripes: ["#ff76a4", "#ffffff", "#c011d7", "#000000", "#2f3cbe"],
  },
  transgender: {
    name: { en: "Transgender", th: "ทรานส์เจนเดอร์ (Transgender)" },
    word: "transgender",
    aka: { en: "Also: trans", th: "หรือเรียกว่า trans" },
    summary: {
      en: "Transgender describes people whose gender identity differs from the gender they were assigned at birth: trans men, trans women and many non-binary people. Some transition medically and some don't; neither makes anyone more or less trans.",
      th: "ทรานส์เจนเดอร์หมายถึงคนที่อัตลักษณ์ทางเพศต่างจากเพศที่ถูกกำหนดตอนเกิด ทั้งผู้ชายข้ามเพศ ผู้หญิงข้ามเพศ และนอนไบนารีหลายคน บางคนเลือกข้ามเพศทางการแพทย์ บางคนไม่ ซึ่งไม่ได้ทำให้ใครเป็นทรานส์มากหรือน้อยกว่ากัน",
    },
    href: entry("transgender"),
    stripes: ["#5bcefa", "#f5a9b8", "#ffffff", "#f5a9b8", "#5bcefa"],
  },
  agender: {
    name: { en: "Agender", th: "เอเจนเดอร์ (Agender)" },
    word: "agender",
    aka: { en: "Also: genderless", th: "หรือเรียกว่า genderless" },
    summary: {
      en: "Agender people have no gender identity, or don't feel they are a woman, a man or any other gender. Some feel more like a person than a gender; some describe themselves as gender-neutral.",
      th: "เอเจนเดอร์คือคนที่ไม่มีอัตลักษณ์ทางเพศ หรือไม่รู้สึกว่าตัวเองเป็นผู้หญิง ผู้ชาย หรือเพศใดเลย บางคนรู้สึกว่าเป็น “คน” มากกว่าเป็นเพศใดเพศหนึ่ง บางคนเรียกตัวเองว่าเป็นกลางทางเพศ",
    },
    href: entry("agender"),
    stripes: [
      "#000000",
      "#bcc4c7",
      "#ffffff",
      "#b7f684",
      "#ffffff",
      "#bcc4c7",
      "#000000",
    ],
  },
  bigender: {
    name: { en: "Bigender", th: "ไบเจนเดอร์ (Bigender)" },
    word: "bigender",
    aka: null,
    summary: {
      en: "Bigender people have two gender identities, either at the same time or moving between the two over time. The two don't have to be man and woman.",
      th: "ไบเจนเดอร์คือคนที่มีอัตลักษณ์ทางเพศสองแบบ อาจพร้อมกัน หรือสลับไปมาระหว่างสองแบบตามเวลา และสองเพศนั้นไม่จำเป็นต้องเป็นชายกับหญิง",
    },
    href: entry("bigender"),
    stripes: [
      "#c479a2",
      "#eda5cd",
      "#d6c7e8",
      "#ffffff",
      "#d6c7e8",
      "#9ac7e8",
      "#6d82d1",
    ],
  },
  genderqueer: {
    name: { en: "Genderqueer", th: "เจนเดอร์เควียร์ (Genderqueer)" },
    word: "genderqueer",
    aka: null,
    summary: {
      en: "Genderqueer is an umbrella for anyone whose experience of gender is queer or outside the norm, in identity, expression or otherwise. It's also an identity of its own, used by people who are cis, trans, both or neither.",
      th: "เจนเดอร์เควียร์เป็นคำร่มสำหรับคนที่ประสบการณ์ทางเพศของตัวเองเป็นเควียร์หรืออยู่นอกบรรทัดฐาน ทั้งในอัตลักษณ์ การแสดงออก หรือด้านอื่น และยังเป็นอัตลักษณ์หนึ่งโดยตัวเอง ใช้ได้ทั้งคนที่เป็นซิส ทรานส์ ทั้งสองอย่าง หรือไม่ใช่ทั้งสองอย่าง",
    },
    href: entry("genderqueer"),
    stripes: ["#b57edc", "#ffffff", "#4a8123"],
  },
  demigirl: {
    name: { en: "Demigirl", th: "เดมิเกิร์ล (Demigirl)" },
    word: "demigirl",
    aka: {
      en: "Also: demiwoman, demigal",
      th: "หรือเรียกว่า demiwoman, demigal",
    },
    summary: {
      en: "A demigirl is partly, but not fully, a girl or a woman. The rest of their gender can be anything, including another gender or no gender at all.",
      th: "เดมิเกิร์ลคือคนที่เป็นเด็กผู้หญิงหรือผู้หญิงเพียงบางส่วน ไม่ใช่ทั้งหมด ส่วนที่เหลือของเพศจะเป็นอะไรก็ได้ รวมถึงเพศอื่นหรือไม่มีเพศเลย",
    },
    href: entry("demigirl"),
    stripes: [
      "#7f7f7f",
      "#c4c4c4",
      "#ffaec9",
      "#ffffff",
      "#ffaec9",
      "#c4c4c4",
      "#7f7f7f",
    ],
  },
  demiboy: {
    name: { en: "Demiboy", th: "เดมิบอย (Demiboy)" },
    word: "demiboy",
    aka: { en: "Also: demiman, demiguy", th: "หรือเรียกว่า demiman, demiguy" },
    summary: {
      en: "A demiboy is partly, but not fully, a boy or a man. The rest of their gender can be anything, including another gender or no gender at all.",
      th: "เดมิบอยคือคนที่เป็นเด็กผู้ชายหรือผู้ชายเพียงบางส่วน ไม่ใช่ทั้งหมด ส่วนที่เหลือของเพศจะเป็นอะไรก็ได้ รวมถึงเพศอื่นหรือไม่มีเพศเลย",
    },
    href: entry("demiboy"),
    stripes: [
      "#7f7f7f",
      "#c4c4c4",
      "#9ad9eb",
      "#ffffff",
      "#9ad9eb",
      "#c4c4c4",
      "#7f7f7f",
    ],
  },
  pangender: {
    name: { en: "Pangender", th: "แพนเจนเดอร์ (Pangender)" },
    word: "pangender",
    aka: null,
    summary: {
      en: "Pangender is a non-binary identity of experiencing many or all genders, whether as several identities at once or as one vast, all-encompassing one.",
      th: "แพนเจนเดอร์เป็นอัตลักษณ์นอนไบนารีที่รู้สึกถึงหลายเพศหรือทุกเพศ ไม่ว่าจะเป็นหลายอัตลักษณ์พร้อมกัน หรือเป็นอัตลักษณ์เดียวที่กว้างใหญ่และครอบคลุมทุกอย่าง",
    },
    href: entry("pangender"),
    stripes: [
      "#fff798",
      "#fedda7",
      "#ffebfb",
      "#ffffff",
      "#ffebfb",
      "#fedda7",
      "#fff798",
    ],
  },
  lesbian: {
    name: { en: "Lesbian", th: "เลสเบี้ยน (Lesbian)" },
    word: "lesbian",
    aka: null,
    summary: {
      en: "Most often a woman attracted to women. More broadly, anyone, often a woman, who feels queer attraction to women, and for many it includes non-binary people too, both as lesbians and as those they're attracted to.",
      th: "ส่วนใหญ่หมายถึงผู้หญิงที่ชอบผู้หญิง ในความหมายที่กว้างขึ้นคือใครก็ได้ (มักเป็นผู้หญิง) ที่รู้สึกดึงดูดแบบเควียร์ต่อผู้หญิง และสำหรับหลายคนยังรวมถึงนอนไบนารีด้วย ทั้งในฐานะเลสเบี้ยนเองและคนที่ถูกดึงดูด",
    },
    href: entry("lesbian"),
    stripes: ["#d52d00", "#ff9a56", "#ffffff", "#d362a4", "#a30262"],
  },
  gay: {
    name: { en: "Gay", th: "เกย์ (Gay)" },
    word: "gay",
    aka: null,
    summary: {
      en: "Most often a man attracted to men; more broadly, men and non-binary people attracted to men and non-binary people, or same-gender attraction in general. It's also used as an umbrella for the whole community.",
      th: "ส่วนใหญ่หมายถึงผู้ชายที่ชอบผู้ชาย ในความหมายที่กว้างขึ้นคือผู้ชายและนอนไบนารีที่ชอบผู้ชายและนอนไบนารี หรือความรู้สึกดึงดูดต่อเพศเดียวกันโดยทั่วไป และยังใช้เป็นคำร่มสำหรับทั้งชุมชนด้วย",
    },
    href: entry("gay"),
    stripes: [
      "#078d70",
      "#26ceaa",
      "#98e8c1",
      "#ffffff",
      "#7bade2",
      "#5049cc",
      "#3d1a78",
    ],
  },
  bisexual: {
    name: { en: "Bisexual", th: "ไบเซ็กชวล (Bisexual)" },
    word: "bisexual",
    aka: { en: "Also: bi", th: "หรือเรียกว่า bi" },
    summary: {
      en: "Bisexual people are attracted to two or more genders, or to genders both like and unlike their own.",
      th: "ไบเซ็กชวลคือคนที่รู้สึกดึงดูดต่อสองเพศขึ้นไป หรือต่อทั้งเพศที่คล้ายและไม่คล้ายกับตัวเอง",
    },
    href: entry("bisexual"),
    stripes: ["#d60270", "#d60270", "#9b4f96", "#0038a8", "#0038a8"],
  },
  pansexual: {
    name: { en: "Pansexual", th: "แพนเซ็กชวล (Pansexual)" },
    word: "pansexual",
    aka: { en: "Also: pan", th: "หรือเรียกว่า pan" },
    summary: {
      en: "Pansexual people can be attracted to people of any gender, often with gender playing little or no part, and attraction coming from personality or connection instead.",
      th: "แพนเซ็กชวลคือคนที่รู้สึกดึงดูดต่อคนได้ทุกเพศ บ่อยครั้งเพศแทบไม่มีผลเลย และความรู้สึกมาจากนิสัยหรือความผูกพันแทน",
    },
    href: entry("pansexual"),
    stripes: ["#ff218c", "#ffd800", "#21b1ff"],
  },
  polysexual: {
    name: { en: "Polysexual", th: "โพลีเซ็กชวล (Polysexual)" },
    word: "polysexual",
    aka: null,
    summary: {
      en: "Polysexual people are attracted to several genders, though not necessarily all of them.",
      th: "โพลีเซ็กชวลคือคนที่รู้สึกดึงดูดต่อหลายเพศ แต่ไม่จำเป็นต้องทุกเพศ",
    },
    href: entry("polysexual"),
    stripes: ["#f61cb9", "#07d569", "#1c92f6"],
  },
  asexual: {
    name: { en: "Asexual", th: "เอเซ็กชวล (Asexual)" },
    word: "asexual",
    aka: { en: "Also: ace", th: "หรือเรียกว่า ace" },
    summary: {
      en: "Asexual people feel little to no sexual attraction to others. They can still have a sex drive, just not one aimed at particular people.",
      th: "เอเซ็กชวลคือคนที่รู้สึกดึงดูดทางเพศต่อคนอื่นน้อยมากหรือไม่รู้สึกเลย ยังอาจมีความต้องการทางเพศได้ แค่ไม่ได้มุ่งไปที่ใครคนใดคนหนึ่ง",
    },
    href: entry("asexual"),
    stripes: ["#000000", "#a3a3a3", "#ffffff", "#800080"],
  },
  aromantic: {
    name: { en: "Aromantic", th: "อะโรแมนติก (Aromantic)" },
    word: "aromantic",
    aka: { en: "Also: aro", th: "หรือเรียกว่า aro" },
    summary: {
      en: "Aromantic people feel little to no romantic attraction, or experience romance in a way that doesn't fit what society expects of it.",
      th: "อะโรแมนติกคือคนที่รู้สึกดึงดูดแบบโรแมนติกน้อยมากหรือไม่รู้สึกเลย หรือมีประสบการณ์เรื่องความรักที่ไม่ตรงกับที่สังคมคาดหวัง",
    },
    href: entry("aromantic"),
    stripes: ["#3da542", "#a7d379", "#ffffff", "#a9a9a9", "#000000"],
  },
} as const satisfies Record<string, IdentityInfo>;

export type Identity = keyof typeof IDENTITIES;

export const isIdentity = (name: string): name is Identity =>
  Object.hasOwn(IDENTITIES, name);

/**
 * Finds the entry of `table` named by `name`, or by a bare prop
 * (`<Flag nonbinary />`, `<dere tsundere />`), ignoring case, dashes and "+"
 * so "Non-Binary" and "LGBTQ+" work too.
 */
export function termFrom<Key extends string>(
  table: Record<Key, unknown>,
  name: string | undefined,
  props: Record<string, unknown>,
): Key | undefined {
  const normalize = (value: string) =>
    value.toLowerCase().replace(/[-_\s+]/g, "");
  const isKey = (key: string): key is Key => Object.hasOwn(table, key);
  if (name) {
    const key = normalize(name);
    return isKey(key) ? key : undefined;
  }
  return Object.keys(props)
    .filter((prop) => props[prop] === true)
    .map(normalize)
    .find(isKey);
}

/** The identity named by `name` or by a bare prop. */
export const identityFrom = (
  name: string | undefined,
  props: Record<string, unknown>,
) => termFrom(IDENTITIES, name, props);

/** True for black and near-black greys, which vanish against the dark page. */
function isDarkNeutral(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return (
    Math.max(r, g, b) < 0x60 && Math.max(r, g, b) - Math.min(r, g, b) < 0x20
  );
}

/** A flag's stripes as gradient stops: no dark neutrals, no repeats in a row. */
export function gradientFor(stripes: readonly string[]) {
  return stripes
    .filter((color) => !isDarkNeutral(color))
    .filter((color, index, all) => color !== all[index - 1])
    .join(", ");
}
