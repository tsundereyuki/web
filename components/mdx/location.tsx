import type { ReactNode } from "react";
import { countryFlagFor, FlagGraphic } from "./flag";
import LocationDialog from "./location-dialog";
import { placeFor } from "./places";

/** A Google Maps search for the place, which opens on that area. */
export function mapsUrl(query: string) {
  const url = new URL("https://www.google.com/maps/search/");
  url.searchParams.set("api", "1");
  url.searchParams.set("query", query);
  return url.toString();
}

/**
 * An inline place for markdown, shown as "Province, Country":
 * `<Location province="Chiang Mai" country="Thailand" />`. Clicking it opens a
 * dialog with a short summary of the place (places.ts) and a button to open
 * it in Google Maps (location-dialog.tsx); it's a link to Google Maps underneath, for a new tab or without JavaScript.
 * Either part may be left out. Children replace the shown text, keeping the
 * link: `<Location province="Bangkok">home</Location>`.
 *
 * A known country gets its flag in front (see COUNTRY_FLAGS).
 *
 * It takes its color from around it, so it works inside `<color>`, gradients
 * included: `<color nonbinary><Location province="Phuket" country="Thailand" /></color>`.
 * For a link background, put `<color>` inside instead (the flag stays outside
 * the gradient): `<Location ...><color nonbinary>Phuket</color></Location>`.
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
  const flag = countryFlagFor(country);
  return (
    <LocationDialog
      place={place}
      href={mapsUrl(place)}
      info={placeFor(province, country)}
      colors={flag ? [...new Set(flag.stripes)] : []}
      flag={
        flag && (
          <>
            <FlagGraphic
              stripes={flag.stripes}
              name={country!.toLowerCase()}
            />{" "}
          </>
        )
      }
    >
      {children ?? place}
    </LocationDialog>
  );
}
