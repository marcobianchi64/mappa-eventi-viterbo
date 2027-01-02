import { textIncludesWholePhrase } from "./phrase-match.js";

/** Coordinate centro abitato — provincia di Terni (appross. ISTAT/OSM). */
export const TERNI_PROVINCE_CENTER = { lat: 42.5636, lng: 12.6427 };

export type GeocodedEventPlace = {
  lat: number;
  lng: number;
  comuneKey: string | null;
  localitaKey: string | null;
  localitaLabel: string | null;
};

const COMUNE_COORDS: Record<string, { lat: number; lng: number }> = {
  acquasparta: { lat: 42.6928, lng: 12.5467 },
  allerona: { lat: 42.8128, lng: 12.0656 },
  alviano: { lat: 42.5892, lng: 12.2994 },
  amelia: { lat: 42.5539, lng: 12.4167 },
  arrone: { lat: 42.5831, lng: 12.7656 },
  attigliano: { lat: 42.515, lng: 12.2975 },
  "avigliano umbro": { lat: 42.3581, lng: 12.4328 },
  baschi: { lat: 42.6694, lng: 12.2169 },
  "calvi dell'umbria": { lat: 42.4056, lng: 12.5667 },
  "castel giorgio": { lat: 42.7025, lng: 12.0958 },
  "castel viscardo": { lat: 42.7556, lng: 12.0056 },
  fabro: { lat: 42.8728, lng: 12.0381 },
  ferentillo: { lat: 42.6231, lng: 12.7894 },
  fiamignano: { lat: 42.4736, lng: 12.7139 },
  ficulle: { lat: 42.8381, lng: 12.0639 },
  giove: { lat: 42.5097, lng: 12.3344 },
  guardea: { lat: 42.6181, lng: 12.2981 },
  "lugnano in teverina": { lat: 42.575, lng: 12.325 },
  montecastrilli: { lat: 42.6489, lng: 12.4889 },
  montecchio: { lat: 42.6619, lng: 12.2881 },
  montefranco: { lat: 42.5244, lng: 12.7639 },
  montegabbione: { lat: 42.9236, lng: 12.0139 },
  "monteleone d'orvieto": { lat: 42.9278, lng: 12.0528 },
  narni: { lat: 42.5197, lng: 12.5144 },
  orvieto: { lat: 42.7181, lng: 12.1106 },
  otricoli: { lat: 42.4169, lng: 12.4831 },
  parrano: { lat: 42.9667, lng: 12.0833 },
  polino: { lat: 42.5936, lng: 12.7139 },
  porano: { lat: 42.6781, lng: 12.1039 },
  "san gemini": { lat: 42.6128, lng: 12.5486 },
  "san venanzo": { lat: 42.8694, lng: 12.2694 },
  stroncone: { lat: 42.5081, lng: 12.6581 },
  terni: { lat: 42.5636168, lng: 12.6426604 },
};

const COMUNE_ALIASES: Record<string, string> = {
  "calvi dell umbria": "calvi dell'umbria",
  "monteleone dorvieto": "monteleone d'orvieto",
  "lugnano in teverina": "lugnano in teverina",
  sangemini: "san gemini",
  "san-gemini": "san gemini",
};

const COMUNE_ALIAS_KEYS_BY_LENGTH = Object.keys(COMUNE_ALIASES).sort((a, b) => b.length - a.length);
const COMUNE_NAMES_BY_LENGTH = Object.keys(COMUNE_COORDS).sort((a, b) => b.length - a.length);

export function normalizeComuneName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[\u2018\u2019\u201B\u2032\u00B4`]/g, "'")
    .replace(/['']/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function resolveComuneKey(raw: string): string | null {
  let key = normalizeComuneName(raw);
  if (!key) return null;
  if (COMUNE_ALIASES[key]) key = COMUNE_ALIASES[key];
  if (COMUNE_COORDS[key]) return key;

  for (const name of COMUNE_NAMES_BY_LENGTH) {
    if (textIncludesWholePhrase(key, name) || textIncludesWholePhrase(name, key)) return name;
  }

  return inferComuneFromText(raw);
}

export function inferComuneFromText(...parts: Array<string | null | undefined>): string | null {
  const haystack = normalizeComuneName(parts.filter(Boolean).join(" "));
  if (!haystack) return null;

  for (const aliasKey of COMUNE_ALIAS_KEYS_BY_LENGTH) {
    if (textIncludesWholePhrase(haystack, aliasKey)) return COMUNE_ALIASES[aliasKey];
  }

  for (const name of COMUNE_NAMES_BY_LENGTH) {
    if (textIncludesWholePhrase(haystack, name)) return name;
  }
  return null;
}

function resolveEventComuneKey(input: {
  comune?: string | null;
  city?: string | null;
  venue?: string | null;
  title?: string | null;
  location?: string | null;
}): string | null {
  const fromText = inferComuneFromText(input.venue, input.location, input.title);
  const fromComune = resolveComuneKey(input.comune ?? "");
  const fromCity = resolveComuneKey(input.city ?? "");
  let fromDeclared = fromComune ?? fromCity;
  if (fromComune && fromCity && fromComune !== fromCity) {
    if (fromComune === "terni" && fromCity !== "terni") fromDeclared = fromCity;
    else if (fromCity === "terni" && fromComune !== "terni") fromDeclared = fromComune;
    else fromDeclared = fromComune;
  }
  if (fromText && fromDeclared && fromText !== fromDeclared) return fromText;
  const loose =
    inferComuneFromText(input.comune) ??
    inferComuneFromText(input.city) ??
    inferComuneFromText(input.location);
  return fromText ?? fromDeclared ?? loose;
}

export function geocodeEventPlace(input: {
  comune?: string | null;
  city?: string | null;
  venue?: string | null;
  title?: string | null;
  location?: string | null;
}): GeocodedEventPlace {
  const comuneKey = resolveEventComuneKey(input);

  if (comuneKey) {
    const coords = COMUNE_COORDS[comuneKey];
    return {
      lat: coords.lat,
      lng: coords.lng,
      comuneKey,
      localitaKey: null,
      localitaLabel: null,
    };
  }

  return {
    lat: TERNI_PROVINCE_CENTER.lat,
    lng: TERNI_PROVINCE_CENTER.lng,
    comuneKey: null,
    localitaKey: null,
    localitaLabel: null,
  };
}

export function formatComuneLabel(comuneKey: string): string {
  if (comuneKey === "calvi dell'umbria") return "Calvi dell'Umbria";
  if (comuneKey === "monteleone d'orvieto") return "Monteleone d'Orvieto";
  if (comuneKey === "lugnano in teverina") return "Lugnano in Teverina";
  if (comuneKey === "san gemini") return "San Gemini";
  if (comuneKey === "san venanzo") return "San Venanzo";
  if (comuneKey === "avigliano umbro") return "Avigliano Umbro";
  if (comuneKey === "castel giorgio") return "Castel Giorgio";
  if (comuneKey === "castel viscardo") return "Castel Viscardo";
  return comuneKey
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function listTerniComuni(): string[] {
  return Object.keys(COMUNE_COORDS).sort((a, b) => a.localeCompare(b, "it"));
}