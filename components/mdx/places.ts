type Text = { en: string; th: string };

export type Place = {
  /** The place's name as it's written, in each language. */
  name: Text;
  /** A short line under the name. */
  kind: Text;
  summary: Text;
};

/**
 * What the location dialog (location-dialog.tsx) says about a place, keyed by
 * "province, country" in lowercase, or the country alone. A place that isn't
 * here still opens the dialog, with just its name and the button.
 */
export const PLACES: Record<string, Place> = {
  "chumphon, thailand": {
    name: { en: "Chumphon, Thailand", th: "ชุมพร, ประเทศไทย" },
    kind: {
      en: "A province in southern Thailand",
      th: "จังหวัดในภาคใต้ของประเทศไทย",
    },
    summary: {
      en: "Chumphon sits on the Gulf of Thailand where the country narrows into its southern peninsula, which is why it's called the gateway to the south. It has a long coastline of quiet beaches and islands, and farms of coffee, durian and other fruit inland. Ferries to Ko Tao leave from here.",
      th: "ชุมพรตั้งอยู่ริมอ่าวไทย ตรงที่ประเทศเริ่มแคบลงเป็นคาบสมุทรภาคใต้ จึงได้ชื่อว่าเป็นประตูสู่ภาคใต้ มีชายฝั่งยาวที่มีชายหาดเงียบสงบและเกาะต่าง ๆ ส่วนด้านในเป็นสวนกาแฟ ทุเรียน และผลไม้อื่น ๆ เรือไปเกาะเต่าก็ออกจากที่นี่",
    },
  },
  "chiang mai, thailand": {
    name: { en: "Chiang Mai, Thailand", th: "เชียงใหม่, ประเทศไทย" },
    kind: {
      en: "A province in northern Thailand",
      th: "จังหวัดในภาคเหนือของประเทศไทย",
    },
    summary: {
      en: "Chiang Mai is the largest city of northern Thailand, set in a valley among mountains. Founded in 1296 as the capital of the Lanna kingdom, its old walled city is full of temples, and Doi Suthep looks over it from the west.",
      th: "เชียงใหม่เป็นเมืองที่ใหญ่ที่สุดในภาคเหนือของไทย ตั้งอยู่ในหุบเขาท่ามกลางภูเขา สร้างขึ้นในปี พ.ศ. 1839 เป็นเมืองหลวงของอาณาจักรล้านนา ในเขตเมืองเก่าที่มีกำแพงล้อมรอบมีวัดอยู่มากมาย และมีดอยสุเทพมองลงมาจากทางทิศตะวันตก",
    },
  },
  bangkok: {
    name: { en: "Bangkok", th: "กรุงเทพมหานคร" },
    kind: { en: "The capital of Thailand", th: "เมืองหลวงของประเทศไทย" },
    summary: {
      en: "Bangkok, Krung Thep in Thai, is Thailand's capital and by far its largest city. It grew up along the Chao Phraya River, and today its temples and canals sit beside busy markets, street food and skyscrapers.",
      th: "กรุงเทพมหานครเป็นเมืองหลวงและเมืองที่ใหญ่ที่สุดของไทยแบบทิ้งห่าง เติบโตขึ้นริมแม่น้ำเจ้าพระยา ทุกวันนี้วัดและคลองอยู่เคียงข้างตลาดที่คึกคัก อาหารริมทาง และตึกระฟ้า",
    },
  },
  thailand: {
    name: { en: "Thailand", th: "ประเทศไทย" },
    kind: {
      en: "A country in Southeast Asia",
      th: "ประเทศในเอเชียตะวันออกเฉียงใต้",
    },
    summary: {
      en: "Thailand stretches from the mountains of the north to a long southern peninsula between the Andaman Sea and the Gulf of Thailand. Its capital is Bangkok.",
      th: "ประเทศไทยทอดยาวจากภูเขาทางภาคเหนือไปจนถึงคาบสมุทรยาวทางภาคใต้ ระหว่างทะเลอันดามันและอ่าวไทย เมืองหลวงคือกรุงเทพมหานคร",
    },
  },
  japan: {
    name: { en: "Japan", th: "ประเทศญี่ปุ่น" },
    kind: {
      en: "An island country in East Asia",
      th: "ประเทศหมู่เกาะในเอเชียตะวันออก",
    },
    summary: {
      en: "Japan is a chain of islands in the Pacific, made up mostly of four main islands: Hokkaido, Honshu, Shikoku and Kyushu. Its capital is Tokyo.",
      th: "ญี่ปุ่นเป็นหมู่เกาะในมหาสมุทรแปซิฟิก ประกอบด้วยเกาะหลักสี่เกาะ ได้แก่ ฮอกไกโด ฮนชู ชิโกกุ และคิวชู เมืองหลวงคือโตเกียว",
    },
  },
};

/** The summary for "province, country", falling back to the province alone, then the country. */
export function placeFor(province?: string, country?: string): Place | null {
  const p = province?.trim().toLowerCase();
  const c = country?.trim().toLowerCase();
  const keys = [p && c ? `${p}, ${c}` : "", p ?? "", p ? "" : (c ?? "")];
  for (const key of keys)
    if (key && Object.hasOwn(PLACES, key)) return PLACES[key];
  return null;
}
