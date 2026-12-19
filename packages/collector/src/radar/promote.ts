import type { SupabaseClient } from "@supabase/supabase-js";
import type { ProbeResult } from "./probe.js";

const MIN_SCORE_AUTO = 4;

export interface PromoteResult {
  probed: number;
  promoted: number;
  skipped: number;
  errors: string[];
}

export async function probeAndPromoteCandidates(options: {
  client: SupabaseClient;
  territoryId: string;
  horizonDays: number;
  limit?: number;
  probeFn: (url: string, horizonDays: number) => Promise<ProbeResult>;
}): Promise<PromoteResult> {
  const limit = options.limit ?? 25;
  const result: PromoteResult = { probed: 0, promoted: 0, skipped: 0, errors: [] };

  const { data: rows, error } = await options.client
    .from("source_candidates")
    .select("id,url,name,status,probe_kind,promoted_source_id")
    .eq("territory_id", options.territoryId)
    .in("status", ["new", "validated"])
    .is("promoted_source_id", null)
    .order("probe_score", { ascending: false })
    .limit(limit);

  if (error) {
    result.errors.push(error.message);
    return result;
  }

  for (const row of rows ?? []) {
    const url = String(row.url);
    result.probed += 1;

    let probe: ProbeResult;
    try {
      probe = await options.probeFn(url, options.horizonDays);
    } catch (err) {
      result.errors.push(`${url}: ${(err as Error).message}`);
      continue;
    }

    await options.client
      .from("source_candidates")
      .update({
        probe_kind: probe.kind,
        probe_acquisition_url: probe.acquisition_url,
        probe_score: probe.score,
        last_probed_at: new Date().toISOString(),
        metadata: probe.details,
      })
      .eq("id", row.id);

    if (!probe.connector || probe.score < MIN_SCORE_AUTO) {
      result.skipped += 1;
      continue;
    }

    const acquisitionUrl = probe.acquisition_url!;
    const existing = await findSourceByAcquisitionUrl(options.client, probe.connector, acquisitionUrl);
    if (existing) {
      await options.client
        .from("source_candidates")
        .update({
          status: "promoted",
          promoted_source_id: existing,
          notes: "Già presente in sources (dedupe URL)",
        })
        .eq("id", row.id);
      result.skipped += 1;
      continue;
    }

    const sourceId = buildRadarSourceId(acquisitionUrl);
    const name =
      (row.name && String(row.name).slice(0, 120)) ||
      hostnameLabel(acquisitionUrl) ||
      "Fonte Radar";

    const connectorConfig =
      probe.connector === "rss-generic"
        ? { feed_url: acquisitionUrl }
        : { feed_url: acquisitionUrl };

    const { error: insertErr } = await options.client.from("sources").insert({
      id: sourceId,
      name: `Radar — ${name}`,
      source_type: "aggregator",
      territory_id: options.territoryId,
      url: url,
      acquisition_mode: "automatic",
      reliability: "C",
      update_frequency: "daily",
      status: "active",
      notes: `Auto-promossa da Radar (probe score ${probe.score}, futuri ${probe.future_items})`,
      connector: probe.connector,
      connector_config: connectorConfig,
    });

    if (insertErr) {
      if (insertErr.message.includes("duplicate key")) {
        result.skipped += 1;
        continue;
      }
      result.errors.push(`${url}: ${insertErr.message}`);
      continue;
    }

    await options.client
      .from("source_candidates")
      .update({
        status: "promoted",
        promoted_source_id: sourceId,
      })
      .eq("id", row.id);

    result.promoted += 1;
  }

  return result;
}

async function findSourceByAcquisitionUrl(
  client: SupabaseClient,
  connector: string,
  acquisitionUrl: string,
): Promise<string | null> {
  const { data } = await client
    .from("sources")
    .select("id,connector,connector_config")
    .eq("connector", connector);

  for (const row of data ?? []) {
    const cfg = row.connector_config as Record<string, unknown> | null;
    if (cfg && String(cfg.feed_url ?? "") === acquisitionUrl) {
      return row.id as string;
    }
  }
  return null;
}

function buildRadarSourceId(acquisitionUrl: string): string {
  const host = hostnameLabel(acquisitionUrl) ?? "feed";
  const slug = host
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  let hash = 0;
  for (const ch of acquisitionUrl) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return `src-radar-${slug}-${hash.toString(36).slice(0, 6)}`;
}

function hostnameLabel(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}