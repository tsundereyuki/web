/** Winter mode: "auto" snows in December, "on" and "off" override it. */
export const WINTER_MODES = ["auto", "on", "off"] as const;
export type WinterMode = (typeof WINTER_MODES)[number];

export function isWinterMode(value: unknown): value is WinterMode {
  return WINTER_MODES.some((mode) => mode === value);
}

/** Whether it snows, by the visitor's own calendar. */
export function isWinter(mode: WinterMode, date: Date): boolean {
  return mode === "auto" ? date.getMonth() === 11 : mode === "on";
}
