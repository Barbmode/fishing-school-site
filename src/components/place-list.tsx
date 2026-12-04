import { ContentText } from "@/components/content-text";
import { outlineButton } from "@/components/link-styles";
import { splitPlaceholders, type Location, type LocationsPage } from "@/content";
import { mapsHref, placeId } from "@/navigation";

type PlaceListProps = {
  locations: readonly Location[];
  words: Pick<LocationsPage, "parkingLabel" | "mapLink">;
};

/**
 * Each place classes meet, as on Where we meet: its name, address and
 * parking note, and a link that opens the visitor's maps app at the
 * address. There is no map on the page itself. Two across on desktop.
 *
 * While any of the address is a placeholder there is nowhere to open yet,
 * so the link is left out; the address shows its placeholder highlighted.
 */
export function PlaceList({ locations, words }: PlaceListProps) {
  return (
    <ul className="grid gap-stack desktop:grid-cols-2 desktop:gap-gutter">
      {locations.map(({ id, name, address, parking }) => (
        <li
          key={id}
          id={placeId(id)}
          className="flex scroll-mt-stack flex-col items-start gap-snug rounded-panel border border-rule p-gutter"
        >
          <h2 className="text-lead font-bold">
            <ContentText value={name} />
          </h2>
          <p>
            <ContentText value={address} />
          </p>
          <p>
            <span className="font-bold">
              <ContentText value={words.parkingLabel} />:
            </span>{" "}
            <ContentText value={parking} />
          </p>
          {isKnown(address) && (
            <a href={mapsHref(address)} className={`mt-snug ${outlineButton}`}>
              <ContentText value={words.mapLink} />
              {/* Every place has this link, so its name says which place. */}
              <span className="sr-only">
                {" for "}
                <ContentText value={name} />
              </span>
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Whether text has no placeholder anywhere in it. */
function isKnown(text: string) {
  return splitPlaceholders(text).every(({ placeholder }) => !placeholder);
}
