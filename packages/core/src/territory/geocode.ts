import { geocodeEventPlace as geocodeEventPlaceViterbo } from "../viterbo-geocode.js";
import {
  geocodeEventPlace as geocodeEventPlaceTerni,
  type GeocodedEventPlace,
} from "../terni-geocode.js";

export function resolveTerritoryRootFromEvent(event: {
  territory_id?: string | null;
}): string {
  const id = (event.territory_id ?? "").trim();
  if (!id) return "IT-VT";
  const parts = id.split("-");
  if (parts.length >= 2 && parts[0] === "IT") {
    return `${parts[0]}-${parts[1]}`;
  }
  return "IT-VT";
}

export function geocodeEventForTerritory(
  territoryRootId: string,
  input: {
    comune?: string | null;
    city?: string | null;
    venue?: string | null;
    title?: string | null;
    location?: string | null;
  },
): GeocodedEventPlace {
  if (territoryRootId === "IT-TR") {
    return geocodeEventPlaceTerni(input);
  }
  return geocodeEventPlaceViterbo(input);
}