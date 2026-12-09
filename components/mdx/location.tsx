import type { ReactNode } from "react";

/** A Google Maps search for the place, which opens on that area. */
export function mapsUrl(query: string) {
  const url = new URL("https://www.google.com/maps/search/");
  url.searchParams.set("api", "1");
  url.searchParams.set("query", query);
  return url.toString();
}

/**
 * An inline place for markdown, shown as "Province, Country" and linking to
 * Google Maps: `<Location province="Chiang Mai" country="Thailand" />`.
 * Either part may be left out. Children replace the shown text, keeping the
 * link: `<Location province="Bangkok">home</Location>`.
 *
 * It takes its color from around it, so it works inside `<color>`, gradients
 * included: `<color nonbinary><Location province="Phuket" country="Thailand" /></color>`.
 */
export default function Location({
  province,
  country,
  children,
}: {
  province?: string;
  country?: string;
  children?: ReactNode;
}) {
  const place = [province, country]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(", ");
  if (!place) return children ?? null;
  return (
    <a
      href={mapsUrl(place)}
      target="_blank"
      rel="noreferrer"
      title={`${place} on Google Maps`}
      data-location={place}
      // Inherit the color (and a <color> gradient's transparent fill) instead
      // of the page's link color, so <color> around it still shows.
      // No underline: the bio and docs underline links, but a place reads as text.
      style={{ color: "inherit", textDecoration: "none" }}
    >
      {children ?? place}
    </a>
  );
}
