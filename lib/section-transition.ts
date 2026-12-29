/**
 * The site and the docs use separate layouts, so neither one's page transition
 * sees the other. This remembers which section was shown last (for this visit,
 * in memory), so the one being entered can slide in from the right side:
 * the docs come in from the right, the site from the left.
 */
export type Section = "site" | "docs";

let current: Section | null = null;

/** Direction a section enters from: 1 from the right, -1 from the left, 0 none. */
export function sectionEntryDirection(section: Section) {
  if (!current || current === section) return 0;
  return section === "docs" ? 1 : -1;
}

/** Record the section on screen; call from an effect once it has mounted. */
export function markSection(section: Section) {
  current = section;
}
