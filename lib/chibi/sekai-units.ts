import { chibis } from "@/generated/chibis";
import { normalizeMeta } from "../theme/background-video";

export type SekaiUnit = keyof typeof chibis;
export type Chibi = {
  src: string;
  width: number;
  height: number;
  /** Where the middle of its feet is, as a share of the width. */
  feet: number;
};

// Each unit's names as Spotify credits them, in Japanese or in English.
const UNIT_NAMES: Record<SekaiUnit, string[]> = {
  leo_need: ["Leo/need"],
  more_more_jump: ["MORE MORE JUMP!"],
  vivid_bad_squad: ["Vivid BAD SQUAD"],
  wonderlands_x_showtime: [
    "ワンダーランズ×ショウタイム",
    "Wonderlands×Showtime",
    "Wonderlands x Showtime",
  ],
  nightcord_at_25: [
    "25時、ナイトコードで。",
    "Nightcord at 25:00",
    "25-ji, Nightcord de.",
  ],
  virtual_singer: ["バーチャル・シンガー", "VIRTUAL SINGER"],
};

// Songs across units credit the singers themselves, as solos do.
const MEMBER_NAMES: Partial<Record<SekaiUnit, string[]>> = {
  leo_need: [
    "星乃一歌",
    "天馬咲希",
    "望月穂波",
    "日野森志歩",
    "Ichika Hoshino",
    "Saki Tenma",
    "Honami Mochizuki",
    "Shiho Hinomori",
  ],
  more_more_jump: [
    "花里みのり",
    "桐谷遥",
    "桃井愛莉",
    "日野森雫",
    "Minori Hanasato",
    "Haruka Kiritani",
    "Airi Momoi",
    "Shizuku Hinomori",
  ],
  vivid_bad_squad: [
    "小豆沢こはね",
    "白石杏",
    "東雲彰人",
    "青柳冬弥",
    "Kohane Azusawa",
    "An Shiraishi",
    "Akito Shinonome",
    "Toya Aoyagi",
  ],
  wonderlands_x_showtime: [
    "天馬司",
    "鳳えむ",
    "草薙寧々",
    "神代類",
    "Tsukasa Tenma",
    "Emu Otori",
    "Nene Kusanagi",
    "Rui Kamishiro",
  ],
  nightcord_at_25: [
    "宵崎奏",
    "朝比奈まふゆ",
    "東雲絵名",
    "暁山瑞希",
    "Kanade Yoisaki",
    "Mafuyu Asahina",
    "Ena Shinonome",
    "Mizuki Akiyama",
  ],
};

const UNITS = new Map(
  (Object.keys(UNIT_NAMES) as SekaiUnit[]).flatMap((unit) =>
    [...UNIT_NAMES[unit], ...(MEMBER_NAMES[unit] ?? [])].map(
      (name) => [normalizeMeta(name), unit] as const,
    ),
  ),
);

/**
 * The Project SEKAI units among the artists, by their own names or their
 * members', in the order credited. A song across units has several.
 */
export function sekaiUnits(artist: string): SekaiUnit[] {
  // Spotify joins artists with ", ", which one romanized name also contains,
  // so the whole credit is tried as well as each artist in it.
  const found = new Set<SekaiUnit>();
  for (const name of [artist, ...artist.split(/\s*,\s*/)]) {
    const unit = UNITS.get(normalizeMeta(name));
    if (unit) found.add(unit);
  }
  return [...found];
}

/** Everyone in the unit, each in a random one of their outfits. */
export function randomCast(
  unit: SekaiUnit,
  random: () => number = Math.random,
): Chibi[] {
  return chibis[unit].map(
    (outfits) => outfits[Math.floor(random() * outfits.length)],
  );
}
