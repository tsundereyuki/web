import type { MvType } from "./background-video";

/**
 * Project SEKAI songs that should always use a given MV type, instead of
 * trying the 3DMV first and then the 2DMV. Titles match without "(feat. …)",
 * case or punctuation, so "DAYBREAK FRONTLINE (feat. …)" matches below.
 * Add `artist` only when two songs share a title.
 *
 * A song set in the API's background_use.json still wins over this list.
 */
export const PJSK_MV_TYPES: {
  song: string;
  artist?: string;
  mvType: Exclude<MvType, "">;
}[] = [
  { song: "DAYBREAK FRONTLINE", mvType: "2dmv" },
  { song: "ペンタトニック", mvType: "2dmv" },
];
