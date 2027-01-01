import type { L2D_OPTIONS } from "@/config/l2d";

/** The model's .model3.json, through the route that holds the key to it. */
export const MODEL_URL = "/api/l2d/fuyuka.model3.json";

/** Live2D's own copy of the Cubism Core, which its licence keeps off npm. */
export const CUBISM_CORE_URL =
  "https://cubism.live2d.com/sdk-web/cubismcore/live2dcubismcore.min.js";

/**
 * Parameters held for as long as the model is shown. This is the model's own
 * watermark expression (水印.exp3.json), which swaps the mark across the body
 * for a small one below the feet. It is black, so it only shows on light pages.
 */
export const ALWAYS_ON: Record<string, number> = { Paramwatermark: 1 };

export type Toggle = {
  id: keyof typeof L2D_OPTIONS;
  label: string;
  /** Turning one on turns the rest of its slot off. */
  slot?:
    "eyes" | "hands" | "bangs" | "back-hair" | "sideburns" | "skirt" | "legs";
  /** Amounts added to the model's parameters while on. */
  params: Record<string, number>;
};

/** Hides the resting left forearm, which these poses draw again. */
const LEFT_FOREARM = { Param213: 1 };

/**
 * The model's VTube Studio expressions (*.exp3.json), all but the watermark
 * held above. Ones that share a parameter share a slot.
 */
export const TOGGLES: { title: string; items: Toggle[] }[] = [
  {
    title: "Face",
    items: [
      { id: "blush", label: "Blush", params: { ParamCheek: 1 } },
      {
        id: "angry",
        label: "Angry",
        params: { ParamBrowLAngle: -1, ParamBrowRAngle: -1, Param20: 1 },
      },
      { id: "gloomy", label: "Gloomy", params: { Param123: 1 } },
      { id: "tears", label: "Tears", params: { cryeye: 1 } },
      { id: "blood", label: "Blood", params: { Param211: 1 } },
      { id: "tongue", label: "Tongue out", params: { TongueOut: 1 } },
      {
        id: "no-piercing",
        label: "No tongue piercing",
        params: { paramsyc9: 1 },
      },
      { id: "no-drool", label: "No drool", params: { paramsyc8: 1 } },
      { id: "no-eye-mole", label: "No eye mole", params: { Param26: 1 } },
      { id: "no-mouth-mole", label: "No mouth mole", params: { Param25: 1 } },
    ],
  },
  {
    title: "Eyes",
    items: [
      { id: "stars", label: "Star eyes", slot: "eyes", params: { stareye: 1 } },
      {
        id: "hearts",
        label: "Heart eyes",
        slot: "eyes",
        params: { hearteye: 1 },
      },
      { id: "round-pupils", label: "Round pupils", params: { paramsyc5: 1 } },
      { id: "no-highlights", label: "No highlights", params: { paramsyc6: 1 } },
      { id: "glasses", label: "Glasses", params: { parameyeglass: 1 } },
      { id: "eyepatch", label: "Eye patch", params: { parameyeribon: 1 } },
    ],
  },
  {
    title: "Hands",
    items: [
      {
        id: "shh",
        label: "Shh",
        slot: "hands",
        params: { ...LEFT_FOREARM, Param198: 1 },
      },
      {
        id: "cheek",
        label: "Left hand on cheek",
        slot: "hands",
        params: { ...LEFT_FOREARM, Param197: 1 },
      },
      {
        id: "right-cheek",
        label: "Right hand on cheek",
        params: { Param214: 1, Param196: 1 },
      },
      {
        id: "mic",
        label: "Mic",
        slot: "hands",
        params: { ...LEFT_FOREARM, Parammkf: 1 },
      },
      {
        id: "tarot",
        label: "Tarot card",
        slot: "hands",
        params: { ...LEFT_FOREARM, Param192: 1 },
      },
      {
        id: "tarot-reverse",
        label: "Tarot card (reverse)",
        slot: "hands",
        params: { ...LEFT_FOREARM, Param192: 1, Param194: 1 },
      },
      {
        id: "cotton-swab",
        label: "Cotton swab",
        slot: "hands",
        params: { ...LEFT_FOREARM, Param191: 1 },
      },
      {
        id: "cotton-swab-plain",
        label: "Cotton swab (plain)",
        slot: "hands",
        params: { ...LEFT_FOREARM, Param191: 1, Param226: 1 },
      },
      {
        id: "dagger",
        label: "Dagger",
        slot: "hands",
        params: { ...LEFT_FOREARM, Param195: 1 },
      },
    ],
  },
  {
    title: "Hair",
    items: [
      { id: "black-hair", label: "Black hair", params: { Param200: 20 } },
      {
        id: "short-bangs",
        label: "Shorter bangs",
        slot: "bangs",
        params: { Param208: -0.72 },
      },
      {
        id: "long-bangs",
        label: "Longer bangs",
        slot: "bangs",
        params: { Param208: 1 },
      },
      {
        id: "short-sideburns",
        label: "Shorter sideburns",
        slot: "sideburns",
        params: { Param225: -0.46 },
      },
      {
        id: "long-sideburns",
        label: "Longer sideburns",
        slot: "sideburns",
        params: { Param225: 1 },
      },
      {
        id: "no-sideburns",
        label: "No sideburns",
        slot: "sideburns",
        params: { Param227: 1 },
      },
      {
        id: "short-back-hair",
        label: "Shorter back hair",
        slot: "back-hair",
        params: { Param201: -1 },
      },
      {
        id: "long-back-hair",
        label: "Longer back hair",
        slot: "back-hair",
        params: { Param201: 1 },
      },
    ],
  },
  {
    title: "Head",
    items: [
      { id: "no-horns", label: "No horns", params: { Param207: 1 } },
      { id: "no-horn-veil", label: "No horn veil", params: { paramsyc7: 1 } },
      { id: "no-ears", label: "No ears", params: { Param203: 1 } },
      { id: "no-rose", label: "No roses", params: { Param19: 1 } },
      { id: "no-left-veil", label: "No left veil", params: { Param21: 1 } },
      {
        id: "no-right-headwear",
        label: "No right headwear",
        params: { Param24: 1 },
      },
    ],
  },
  {
    title: "Outfit",
    items: [
      {
        id: "short-skirt",
        label: "Short skirt",
        slot: "skirt",
        params: { paramqz: 1 },
      },
      {
        id: "shorter-skirt",
        label: "Shorter skirt",
        slot: "skirt",
        params: { paramqz: 1, Param199: -10 },
      },
      {
        id: "longer-skirt",
        label: "Longer skirt",
        slot: "skirt",
        params: { paramqz: 1, Param199: 10 },
      },
      { id: "no-back-skirt", label: "No back skirt", params: { paramqz2: 1 } },
      { id: "no-sleeves", label: "No sleeves", params: { paramsyc2: 1 } },
      {
        id: "no-sleeve-ruffles",
        label: "No sleeve ruffles",
        params: { paramsyc4: 1 },
      },
      { id: "no-chest-veil", label: "No chest veil", params: { paramsyc: 1 } },
      {
        id: "no-chest-strap",
        label: "No chest strap",
        params: { paramsyc3: 1 },
      },
    ],
  },
  {
    title: "Pose",
    items: [
      { id: "lean", label: "Lean forward", params: { FacePositionZ2: -10 } },
      {
        id: "legs-apart",
        label: "Legs apart",
        slot: "legs",
        params: { StepL: 10 },
      },
      {
        id: "legs-together",
        label: "Legs together",
        slot: "legs",
        params: { StepL: -10 },
      },
      { id: "breath", label: "Visible breath", params: { tmik: 1 } },
      { id: "flash", label: "Flash", params: { paramxx: 1 } },
      { id: "flying-head", label: "Flying head", params: { paramhead: 1 } },
    ],
  },
];

const ALL = TOGGLES.flatMap((group) => group.items);

/** The active toggle ids after flipping one, keeping one per slot. */
export function flip(active: readonly string[], id: string): string[] {
  if (active.includes(id)) return active.filter((other) => other !== id);
  const slot = ALL.find((toggle) => toggle.id === id)?.slot;
  return [
    ...active.filter(
      (other) =>
        !slot || ALL.find((toggle) => toggle.id === other)?.slot !== slot,
    ),
    id,
  ];
}

/** The toggles that config/l2d.ts turns on, keeping the last one per slot. */
export function startingToggles(options: Record<string, boolean>) {
  return Object.entries(options)
    .filter(([, on]) => on)
    .reduce<string[]>((active, [id]) => flip(active, id), []);
}

/** The source of config/l2d.ts with only the active toggles true. */
export function writeOptions(source: string, active: readonly string[]) {
  return ALL.reduce((text, { id }) => {
    const line = new RegExp(`^(\\s*"?${id}"?: )(?:true|false),`, "m");
    if (!line.test(text)) throw new Error(`config/l2d.ts has no ${id}`);
    return text.replace(line, `$1${active.includes(id)},`);
  }, source);
}

/**
 * The amount to add to every parameter a toggle can touch. Ones that are off
 * stay listed at 0, so the viewer can ease them back.
 */
export function toggleTargets(active: readonly string[]) {
  const targets: Record<string, number> = {};
  for (const { id, params } of ALL)
    for (const [param, value] of Object.entries(params)) {
      targets[param] ??= 0;
      if (active.includes(id)) targets[param] = value;
    }
  return targets;
}
