/** Winter mode: it snows in December unless "off". */
export const WINTER_MODES = ["auto", "on", "off"] as const;
export type WinterMode = (typeof WINTER_MODES)[number];

export function isWinterMode(value: unknown): value is WinterMode {
  return WINTER_MODES.some((mode) => mode === value);
}

/** December, by the visitor's own calendar. The setting only shows then. */
export const isWinterSeason = (date: Date) => date.getMonth() === 11;

/**
 * Whether it snows. Never outside December, whatever was saved: the setting is
 * hidden then, so a saved "on" couldn't be switched off.
 */
export function isWinter(mode: WinterMode, date: Date): boolean {
  return isWinterSeason(date) && mode !== "off";
}
