type Text = { en: string; th: string };

export type DereInfo = {
  /** The dialog's heading. */
  name: Text;
  /** The word in Japanese, and what it's made of when a source says. */
  origin: Text;
  /** Summarized in our own words from `source`. */
  summary: Text;
  source: { href: string; label: Text };
  /** The heart's halves: how they act, then how they love. */
  colors: readonly [string, string];
};

const LINGOPIE = {
  href: "https://lingopie.com/blog/anime-types-of-dere/",
  label: {
    en: "Lingopie's guide to dere types",
    th: "คู่มือประเภทเดเระของ Lingopie",
  },
};
const LEGIT = {
  href: "https://www.legit.ng/1347283-most-popular-dere-types-anime-manga-explained.html",
  label: {
    en: "Legit.ng's list of dere types",
    th: "รายการประเภทเดเระของ Legit.ng",
  },
};

/** Every dere type `<dere>` knows. Add one here and the tag picks it up. */
export const DERES = {
  tsundere: {
    name: { en: "Tsundere", th: "ซึนเดเระ (Tsundere)" },
    origin: {
      en: "ツンデレ: tsuntsun (aloof) + deredere (lovey-dovey)",
      th: "ツンデレ: tsuntsun (ท่าทีเย็นชา) + deredere (หลงรักหัวปักหัวปำ)",
    },
    summary: {
      en: "A tsundere acts cold, prickly or even hostile toward the person they like, then turns shy and sweet when their guard slips. The feelings are real; admitting them is the hard part.",
      th: "ซึนเดเระคือคนที่ทำตัวเย็นชา ปากแข็ง หรือถึงขั้นหาเรื่องคนที่ตัวเองชอบ แต่พอเผลอก็จะเขินและอ่อนหวานขึ้นมา ความรู้สึกนั้นมีอยู่จริง แค่ยอมรับออกมายากเท่านั้นเอง",
    },
    source: LINGOPIE,
    colors: ["#60a5fa", "#f472b6"],
  },
  yandere: {
    name: { en: "Yandere", th: "ยันเดเระ (Yandere)" },
    origin: {
      en: "ヤンデレ: yanderu (to be sick) + deredere (lovey-dovey)",
      th: "ヤンデレ: yanderu (ป่วยทางใจ) + deredere (หลงรักหัวปักหัวปำ)",
    },
    summary: {
      en: "A yandere seems sweet and ordinary at first, but their love is obsessive and possessive, and they may turn to violence to keep the person they love to themselves.",
      th: "ยันเดเระดูอ่อนหวานและปกติดีในตอนแรก แต่ความรักของพวกเขาทั้งหมกมุ่นและหวงแหน จนอาจถึงขั้นใช้ความรุนแรงเพื่อเก็บคนที่รักไว้กับตัวเองคนเดียว",
    },
    source: LINGOPIE,
    colors: ["#ef4444", "#f9a8d4"],
  },
  kuudere: {
    name: { en: "Kuudere", th: "คูเดเระ (Kuudere)" },
    origin: {
      en: "クーデレ: kuuru (cool) + deredere (lovey-dovey)",
      th: "クーデレ: kuuru (คูล, เยือกเย็น) + deredere (หลงรักหัวปักหัวปำ)",
    },
    summary: {
      en: "A kuudere is calm, blunt and hard to read, rarely showing emotion even under pressure. Underneath they care a lot, and the right person gets to see it.",
      th: "คูเดเระเป็นคนนิ่ง พูดตรง และอ่านยาก แทบไม่แสดงอารมณ์แม้ในเวลากดดัน แต่ลึก ๆ แล้วใส่ใจมาก และคนที่ใช่จะได้เห็นด้านนั้น",
    },
    source: LINGOPIE,
    colors: ["#38bdf8", "#e0f2fe"],
  },
  dandere: {
    name: { en: "Dandere", th: "ดันเดเระ (Dandere)" },
    origin: {
      en: "ダンデレ: danmari (silence) + deredere (lovey-dovey)",
      th: "ダンデレ: danmari (ความเงียบ) + deredere (หลงรักหัวปักหัวปำ)",
    },
    summary: {
      en: "A dandere is quiet and shy, and mostly speaks only when spoken to. Alone with someone they trust or like, they open up and turn out to be warm and sweet.",
      th: "ดันเดเระเป็นคนเงียบและขี้อาย ส่วนใหญ่จะพูดก็ต่อเมื่อมีคนคุยด้วย แต่เมื่ออยู่กับคนที่ไว้ใจหรือชอบตามลำพัง ก็จะเปิดใจและกลายเป็นคนอบอุ่นอ่อนหวาน",
    },
    source: LINGOPIE,
    colors: ["#a78bfa", "#fbcfe8"],
  },
  deredere: {
    name: { en: "Deredere", th: "เดเระเดเระ (Deredere)" },
    origin: { en: "デレデレ: lovey-dovey", th: "デレデレ: หลงรักหัวปักหัวปำ" },
    summary: {
      en: 'A deredere hides nothing: cheerful, friendly to nearly everyone, and openly affectionate with the person they love. It is the "dere" that every other type is built on.',
      th: 'เดเระเดเระไม่ปิดบังอะไรเลย ร่าเริง เป็นมิตรกับแทบทุกคน และแสดงความรักต่อคนที่ชอบอย่างเปิดเผย เป็นคำว่า "เดเระ" ที่ทุกประเภทอื่นต่อยอดมา',
    },
    source: LINGOPIE,
    colors: ["#fb7185", "#fda4af"],
  },
  himedere: {
    name: { en: "Himedere", th: "ฮิเมะเดเระ (Himedere)" },
    origin: {
      en: "姫デレ: hime (princess) + deredere (lovey-dovey)",
      th: "姫デレ: hime (เจ้าหญิง) + deredere (หลงรักหัวปักหัวปำ)",
    },
    summary: {
      en: "A himedere wants to be treated like a princess, whether or not they are one. They come across as proud and demanding, above all with the person they like.",
      th: "ฮิเมะเดเระอยากให้คนอื่นปฏิบัติต่อตัวเองเหมือนเจ้าหญิง ไม่ว่าจะเป็นเจ้าหญิงจริงหรือไม่ จึงดูหยิ่งและเอาแต่ใจ โดยเฉพาะกับคนที่ชอบ",
    },
    source: LINGOPIE,
    colors: ["#f0abfc", "#fde68a"],
  },
  oujidere: {
    name: { en: "Oujidere", th: "โอจิเดเระ (Oujidere)" },
    origin: {
      en: "王子デレ: ouji (prince) + deredere (lovey-dovey)",
      th: "王子デレ: ouji (เจ้าชาย) + deredere (หลงรักหัวปักหัวปำ)",
    },
    summary: {
      en: "The prince to the himedere's princess: an oujidere carries themself like royalty and expects to be treated that way, by their love interest too.",
      th: "เจ้าชายที่คู่กับเจ้าหญิงแบบฮิเมะเดเระ โอจิเดเระวางตัวเหมือนเชื้อพระวงศ์และคาดหวังให้คนอื่นปฏิบัติต่อตัวเองแบบนั้น รวมถึงคนที่ชอบด้วย",
    },
    source: LINGOPIE,
    colors: ["#818cf8", "#fde68a"],
  },
  kamidere: {
    name: { en: "Kamidere", th: "คามิเดเระ (Kamidere)" },
    origin: {
      en: "神デレ: kami (god) + deredere (lovey-dovey)",
      th: "神デレ: kami (เทพเจ้า) + deredere (หลงรักหัวปักหัวปำ)",
    },
    summary: {
      en: "A kamidere has a god complex: proud, arrogant and sure they stand above everyone else. Power often matters more to them than love does.",
      th: "คามิเดเระคิดว่าตัวเองเป็นดั่งเทพเจ้า หยิ่งทะนงและมั่นใจว่าตัวเองอยู่เหนือทุกคน อำนาจมักสำคัญกับพวกเขามากกว่าความรัก",
    },
    source: LEGIT,
    colors: ["#facc15", "#fef9c3"],
  },
  bakadere: {
    name: { en: "Bakadere", th: "บากะเดเระ (Bakadere)" },
    origin: {
      en: "バカデレ: baka (fool) + deredere (lovey-dovey)",
      th: "バカデレ: baka (คนซื่อบื้อ) + deredere (หลงรักหัวปักหัวปำ)",
    },
    summary: {
      en: "A bakadere is ditzy, clumsy and forgetful, and often misses what others feel. What they lack in sense they make up for in innocence and charm.",
      th: "บากะเดเระเป็นคนเปิ่น ซุ่มซ่าม ขี้ลืม และมักไม่ทันสังเกตความรู้สึกของคนอื่น แต่ชดเชยด้วยความไร้เดียงสาและความน่ารัก",
    },
    source: LINGOPIE,
    colors: ["#fb923c", "#fde047"],
  },
  hajidere: {
    name: { en: "Hajidere", th: "ฮาจิเดเระ (Hajidere)" },
    origin: {
      en: "恥デレ: haji (embarrassment) + deredere (lovey-dovey)",
      th: "恥デレ: haji (ความเขินอาย) + deredere (หลงรักหัวปักหัวปำ)",
    },
    summary: {
      en: "A hajidere gets flustered by romance: nervous and blushing around their crush, though they can be perfectly sociable with friends.",
      th: "ฮาจิเดเระจะเขินจนทำตัวไม่ถูกเมื่อเป็นเรื่องความรัก ทั้งประหม่าและหน้าแดงเมื่ออยู่ใกล้คนที่ชอบ ทั้งที่อยู่กับเพื่อนก็เข้าสังคมได้ตามปกติ",
    },
    source: LINGOPIE,
    colors: ["#f87171", "#fecdd3"],
  },
  hinedere: {
    name: { en: "Hinedere", th: "ฮิเนะเดเระ (Hinedere)" },
    origin: {
      en: "ヒネデレ",
      th: "ヒネデレ",
    },
    summary: {
      en: "A hinedere is cynical, sarcastic and cold, with a low opinion of the world. There is a soft side too, but it takes time to show.",
      th: "ฮิเนะเดเระเป็นคนมองโลกในแง่ร้าย ช่างประชด และเย็นชา มีด้านที่อ่อนโยนอยู่เหมือนกัน แต่ต้องใช้เวลากว่าจะได้เห็น",
    },
    source: LEGIT,
    colors: ["#94a3b8", "#c4b5fd"],
  },
  goudere: {
    name: { en: "Goudere", th: "โกเดเระ (Goudere)" },
    origin: {
      en: "豪デレ: gougou (boisterous) + deredere (lovey-dovey)",
      th: "豪デレ: gougou (เอิกเกริก) + deredere (หลงรักหัวปักหัวปำ)",
    },
    summary: {
      en: "A goudere goes all out to impress the person they love, with grand gestures nobody asked for and not much thought about whether they are wanted.",
      th: "โกเดเระทุ่มสุดตัวเพื่อให้คนที่รักประทับใจ ด้วยการกระทำยิ่งใหญ่ที่ไม่มีใครขอ และไม่ค่อยได้คิดว่าอีกฝ่ายต้องการหรือเปล่า",
    },
    source: LINGOPIE,
    colors: ["#f97316", "#fca5a5"],
  },
  mayadere: {
    name: { en: "Mayadere", th: "มายาเดเระ (Mayadere)" },
    origin: { en: "マヤデレ", th: "マヤデレ" },
    summary: {
      en: "A mayadere starts out as an enemy and switches sides after falling in love. They stay dangerous, though, and betraying them is a bad idea.",
      th: "มายาเดเระเริ่มต้นจากการเป็นศัตรู แล้วย้ายข้างหลังจากตกหลุมรัก แต่ก็ยังอันตรายอยู่ และการหักหลังพวกเขาไม่ใช่ความคิดที่ดี",
    },
    source: LEGIT,
    colors: ["#a855f7", "#f43f5e"],
  },
  undere: {
    name: { en: "Undere", th: "อุนเดเระ (Undere)" },
    origin: { en: "うんデレ", th: "うんデレ" },
    summary: {
      en: "An undere says yes to everything the person they love says, agreeing with them on anything to stay close.",
      th: "อุนเดเระตอบตกลงกับทุกอย่างที่คนที่รักพูด เห็นด้วยไปหมดทุกเรื่องเพื่อให้ได้อยู่ใกล้ ๆ",
    },
    source: LEGIT,
    colors: ["#34d399", "#fbcfe8"],
  },
  sadodere: {
    name: { en: "Sadodere", th: "ซาโดเดเระ (Sadodere)" },
    origin: {
      en: "サドデレ: sado (sadist) + deredere (lovey-dovey)",
      th: "サドデレ: sado (ซาดิสต์) + deredere (หลงรักหัวปักหัวปำ)",
    },
    summary: {
      en: "A sadodere enjoys toying with others, and the person they love is no exception: teasing, manipulating and humiliating them is how the affection comes out.",
      th: "ซาโดเดเระสนุกกับการปั่นหัวคนอื่น และคนที่รักก็ไม่ได้รับการยกเว้น การแกล้ง ชักใย และทำให้อับอายคือวิธีแสดงความรักของพวกเขา",
    },
    source: LEGIT,
    colors: ["#e11d48", "#c084fc"],
  },
  darudere: {
    name: { en: "Darudere", th: "ดารุเดเระ (Darudere)" },
    origin: {
      en: "ダルデレ: darui (sluggish) + deredere (lovey-dovey)",
      th: "ダルデレ: darui (เฉื่อยชา) + deredere (หลงรักหัวปักหัวปำ)",
    },
    summary: {
      en: "A darudere is lazy, tired and unbothered by nearly everything.",
      th: "ดารุเดเระเป็นคนขี้เกียจ เหนื่อยง่าย และไม่ยี่หระกับแทบทุกเรื่อง",
    },
    source: LEGIT,
    colors: ["#a8a29e", "#fcd34d"],
  },
  shundere: {
    name: { en: "Shundere", th: "ชุนเดเระ (Shundere)" },
    origin: {
      en: "しゅんデレ: shun (a gloomy sound) + deredere (lovey-dovey)",
      th: "しゅんデレ: shun (เสียงแสดงความหดหู่) + deredere (หลงรักหัวปักหัวปำ)",
    },
    summary: {
      en: "A shundere is almost always sad and low on energy, and rarely smiles.",
      th: "ชุนเดเระดูเศร้าและไม่มีแรงแทบตลอดเวลา และไม่ค่อยยิ้ม",
    },
    source: LINGOPIE,
    colors: ["#64748b", "#93c5fd"],
  },
  utsudere: {
    name: { en: "Utsudere", th: "อุตสึเดเระ (Utsudere)" },
    origin: {
      en: "鬱デレ: utsu (depression) + deredere (lovey-dovey)",
      th: "鬱デレ: utsu (ความซึมเศร้า) + deredere (หลงรักหัวปักหัวปำ)",
    },
    summary: {
      en: "An utsudere is often sad and depressed, usually with a reason behind it, such as being bullied.",
      th: "อุตสึเดเระมักเศร้าและหดหู่ โดยทั่วไปมีสาเหตุอยู่เบื้องหลัง เช่น การถูกกลั่นแกล้ง",
    },
    source: LEGIT,
    colors: ["#6366f1", "#94a3b8"],
  },
  dorodere: {
    name: { en: "Dorodere", th: "โดโรเดเระ (Dorodere)" },
    origin: {
      en: "ドロデレ: dorodoro (muddled) + deredere (lovey-dovey)",
      th: "ドロデレ: dorodoro (ขุ่นมัว) + deredere (หลงรักหัวปักหัวปำ)",
    },
    summary: {
      en: "A dorodere is all smiles on the surface, even with people they dislike, while their real and messier feelings stay hidden.",
      th: "โดโรเดเระยิ้มแย้มเป็นมิตรจากภายนอก แม้กับคนที่ไม่ชอบ ส่วนความรู้สึกจริงที่ยุ่งเหยิงกว่านั้นถูกซ่อนเอาไว้",
    },
    source: LINGOPIE,
    colors: ["#c026d3", "#a3a3a3"],
  },
  nyandere: {
    name: { en: "Nyandere", th: "เนียนเดเระ (Nyandere)" },
    origin: {
      en: "ニャンデレ: nyan (meow) + deredere (lovey-dovey)",
      th: "ニャンデレ: nyan (เหมียว) + deredere (หลงรักหัวปักหัวปำ)",
    },
    summary: {
      en: 'A nyandere is the cat of the family, with catlike habits and a "nyan" at the end of their sentences. Some are actual catgirls.',
      th: 'เนียนเดเระคือแมวประจำกลุ่ม มีนิสัยเหมือนแมวและลงท้ายประโยคด้วย "เนียน" บางคนก็เป็นสาวหูแมวจริง ๆ',
    },
    source: LEGIT,
    colors: ["#fbbf24", "#f9a8d4"],
  },
} as const satisfies Record<string, DereInfo>;

export type DereType = keyof typeof DERES;
