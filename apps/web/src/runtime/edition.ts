import { resolveAtlasEdition } from "@atlas/core";

export const ACTIVE_ATLAS_EDITION = resolveAtlasEdition(
  import.meta.env.VITE_ATLAS_EDITION_ID as string | undefined,
);