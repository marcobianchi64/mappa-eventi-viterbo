import type { TerritoryResolver } from "./resolver.js";
import { viterboTerritoryResolver } from "./viterbo-resolver.js";
import { terniTerritoryResolver } from "./terni-resolver.js";

const BY_ROOT: Record<string, TerritoryResolver> = {
  "IT-VT": viterboTerritoryResolver,
  "IT-TR": terniTerritoryResolver,
};

export function getTerritoryResolver(territoryRootId: string): TerritoryResolver {
  return BY_ROOT[territoryRootId] ?? viterboTerritoryResolver;
}