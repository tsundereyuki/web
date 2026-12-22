/**
 * The model's .model3.json. Set NEXT_PUBLIC_L2D_MODEL_URL to load it from
 * elsewhere, such as an R2 bucket that allows this site through CORS; it's read
 * at build time. Otherwise it's the local, gitignored copy that
 * `bun run l2d:import` writes, which can be missing.
 */
export const MODEL_URL =
  process.env.NEXT_PUBLIC_L2D_MODEL_URL?.trim() ||
  "/l2d/model/model.model3.json";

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
  id: string;
  label: string;
  /** Turning one on turns the rest of its slot off. */
  slot?: "eyes" | "hands";
  /** Amounts added to the model's parameters while on. */
  params: Record<string, number>;
};

/** Hides the resting left forearm, which these poses draw again. */
const LEFT_FOREARM = { Param213: 1 };

/** The model's VTube Studio expressions that suit a mascot. */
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
      { id: "stars", label: "Star eyes", slot: "eyes", params: { stareye: 1 } },
      {
        id: "hearts",
        label: "Heart eyes",
        slot: "eyes",
        params: { hearteye: 1 },
      },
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
        label: "Hand on cheek",
        slot: "hands",
        params: { ...LEFT_FOREARM, Param197: 1 },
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
    ],
  },
  {
    title: "Look",
    items: [
      { id: "glasses", label: "Glasses", params: { parameyeglass: 1 } },
      { id: "eyepatch", label: "Eye patch", params: { parameyeribon: 1 } },
      { id: "black-hair", label: "Black hair", params: { Param200: 20 } },
      { id: "no-horns", label: "No horns", params: { Param207: 1 } },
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
