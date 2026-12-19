import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface RadarSeed {
  url: string;
  label?: string;
}

export interface TerritoryRadarConfig {
  collect_horizon_days: number;
  radar_seeds: RadarSeed[];
}

const DEFAULT_CONFIG: TerritoryRadarConfig = {
  collect_horizon_days: 60,
  radar_seeds: [],
};

export async function loadTerritoryRadarConfig(
  client: SupabaseClient,
  territoryId: string,
): Promise<TerritoryRadarConfig> {
  const { data, error } = await client
    .from("territories")
    .select("config")
    .eq("id", territoryId)
    .maybeSingle();

  if (error || !data?.config || typeof data.config !== "object") {
    return { ...DEFAULT_CONFIG };
  }

  const raw = data.config as Record<string, unknown>;
  const days = Number(raw.collect_horizon_days);
  const seedsRaw = Array.isArray(raw.radar_seeds) ? raw.radar_seeds : [];

  const radar_seeds: RadarSeed[] = [];
  for (const entry of seedsRaw) {
    if (!entry || typeof entry !== "object") continue;
    const url = String((entry as RadarSeed).url ?? "").trim();
    if (!url) continue;
    radar_seeds.push({
      url,
      label: (entry as RadarSeed).label ? String((entry as RadarSeed).label) : undefined,
    });
  }

  return {
    collect_horizon_days: Number.isFinite(days) && days > 0 ? Math.min(days, 365) : 60,
    radar_seeds,
  };
}

export function createServiceClient(url: string, serviceRoleKey: string): SupabaseClient {
  return createClient(url, serviceRoleKey);
}