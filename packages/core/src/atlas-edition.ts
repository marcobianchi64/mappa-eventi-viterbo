import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from "./constants.js";
import type { AtlasGeoContext } from "./atlas-geo.js";

/** Configurazione territorio/edizione Atlas (una per deploy; multi-provincia / nazionale in futuro). */
export interface AtlasEdition {
  id: string;
  /** Chiave territorio DB (es. IT-VT, IT-RM). */
  territoryId: string;
  /** Contesto geo per servizi esterni e collector futuri. */
  geo: AtlasGeoContext;
  /** Nome luogo nell’intestazione: «Programma eventi a Viterbo». */
  placeName: string;
  /** Contesto breve sotto il titolo: «e provincia», «e Lazio», … */
  placeScope: string;
  mapCenter: [number, number];
  mapZoom: number;
  /** Filtro eventi lato client dopo il fetch (italia = tutti). */
  eventTerritoryFilter?: "none" | "province";
}

export const VITERBO_EDITION: AtlasEdition = {
  id: "viterbo",
  territoryId: "IT-VT",
  geo: {
    countryCode: "IT",
    regionSlug: "lazio",
    provinceSlug: "viterbo",
    provinceCode: "VT",
    municipalitySlug: "viterbo",
    municipalityName: "Viterbo",
  },
  placeName: "Viterbo",
  placeScope: "e provincia",
  mapCenter: DEFAULT_MAP_CENTER,
  mapZoom: DEFAULT_MAP_ZOOM,
  eventTerritoryFilter: "province",
};

export const TERNI_EDITION: AtlasEdition = {
  id: "terni",
  territoryId: "IT-TR",
  geo: {
    countryCode: "IT",
    regionSlug: "umbria",
    provinceSlug: "terni",
    provinceCode: "TR",
    municipalitySlug: "terni",
    municipalityName: "Terni",
  },
  placeName: "Terni",
  placeScope: "e provincia",
  mapCenter: [42.56, 12.64],
  mapZoom: 10,
  eventTerritoryFilter: "province",
};

export const ITALIA_EDITION: AtlasEdition = {
  id: "italia",
  territoryId: "IT",
  geo: {
    countryCode: "IT",
    regionSlug: "italia",
    provinceSlug: "italia",
    municipalitySlug: "italia",
    municipalityName: "Italia",
  },
  placeName: "Italia",
  placeScope: "",
  mapCenter: [42.8, 12.5],
  mapZoom: 6,
  eventTerritoryFilter: "none",
};

export const ATLAS_EDITION_CATALOG: Record<string, AtlasEdition> = {
  viterbo: VITERBO_EDITION,
  terni: TERNI_EDITION,
  italia: ITALIA_EDITION,
};

export const DEFAULT_ATLAS_EDITION_ID = "viterbo";

export function getAtlasEdition(id?: string | null): AtlasEdition {
  const key = (id ?? "").trim().toLowerCase();
  if (key && ATLAS_EDITION_CATALOG[key]) return ATLAS_EDITION_CATALOG[key];
  return ATLAS_EDITION_CATALOG[DEFAULT_ATLAS_EDITION_ID];
}

/** Compatibilità: edizione di default del deploy (pilota Viterbo). */
export const ATLAS_EDITION: AtlasEdition = getAtlasEdition(DEFAULT_ATLAS_EDITION_ID);

/** Titolo elenco eventi (il territorio è già nel kicker sopra). */
export function getEditionListTitle(_edition: AtlasEdition = ATLAS_EDITION): string {
  return "Programma eventi";
}

/** Sottotitolo territorio per hero e filtri. */
export function getEditionTerritoryLabel(edition: AtlasEdition = ATLAS_EDITION): string {
  const scope = edition.placeScope.trim();
  return scope ? `${edition.placeName} ${scope}` : edition.placeName;
}