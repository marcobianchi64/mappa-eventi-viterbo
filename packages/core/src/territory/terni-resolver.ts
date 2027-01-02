import {
  formatComuneLabel,
  inferComuneFromText,
  listTerniComuni,
  normalizeComuneName,
} from "../terni-geocode.js";
import type { TerritoryResolver } from "./resolver.js";

export const terniTerritoryResolver: TerritoryResolver = {
  territoryRootId: "IT-TR",
  countryCode: "IT",
  listMunicipalityKeys() {
    return listTerniComuni();
  },
  formatMunicipalityLabel(key: string) {
    return formatComuneLabel(normalizeComuneName(key) || key);
  },
  inferMunicipalityFromText(text: string) {
    const key = inferComuneFromText(text);
    return key ? normalizeComuneName(key) : null;
  },
};