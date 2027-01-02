import { getAtlasEdition, DEFAULT_ATLAS_EDITION_ID, type AtlasEdition } from "./atlas-edition.js";

/** Normalizza id edizione da env (VITE_ATLAS_EDITION_ID, server, test). */
export function resolveAtlasEditionId(envValue?: string | null): string {
  const raw = (envValue ?? "").trim().toLowerCase();
  if (!raw) return DEFAULT_ATLAS_EDITION_ID;
  const edition = getAtlasEdition(raw);
  return edition.id;
}

export function resolveAtlasEdition(envValue?: string | null): AtlasEdition {
  return getAtlasEdition(resolveAtlasEditionId(envValue));
}