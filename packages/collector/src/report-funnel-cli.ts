#!/usr/bin/env node
import "../node-websocket-shim.js";
import { config } from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { isEventVisibleInRange } from "@atlas/core";

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, "../.env") });

const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const territoryId = process.env.ATLAS_TERRITORY_ID ?? "IT-VT";

if (!url || !serviceRoleKey) {
  console.error("Variabili richieste: SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const client = createClient(url, serviceRoleKey);

type EventRow = {
  review_status?: string | null;
  verified?: boolean | null;
  archived?: boolean | null;
  lat?: number | null;
  lng?: number | null;
  start_date?: string;
  end_date?: string | null;
};

async function fetchTerritoryEvents(supabase: typeof client, territory: string): Promise<EventRow[]> {
  const pageSize = 1000;
  const maxRows = 15_000;
  const all: EventRow[] = [];
  let offset = 0;

  while (all.length < maxRows) {
    const take = Math.min(pageSize, maxRows - all.length);
    const { data, error } = await supabase
      .from("events")
      .select("review_status,verified,archived,lat,lng,start_date,end_date")
      .eq("territory_id", territory)
      .order("start_date", { ascending: false })
      .range(offset, offset + take - 1);
    if (error) throw new Error(error.message);
    const batch = (data ?? []) as EventRow[];
    all.push(...batch);
    if (batch.length < take) break;
    offset += batch.length;
  }
  return all;
}

async function main(): Promise<void> {
  const [
    sourcesRes,
    candidatesRes,
    eventsRes,
    radarRes,
    syncRes,
    territoryRes,
  ] = await Promise.all([
    client.from("sources").select("id,status,acquisition_mode,connector").eq("territory_id", territoryId),
    client.from("source_candidates").select("status,probe_kind,promoted_source_id").eq("territory_id", territoryId),
    fetchTerritoryEvents(client, territoryId),
    client
      .from("radar_runs")
      .select("started_at,status,candidates_upserted")
      .eq("territory_id", territoryId)
      .order("started_at", { ascending: false })
      .limit(1),
    client
      .from("source_sync_logs")
      .select("source_id,status,events_found,events_inserted,started_at")
      .order("started_at", { ascending: false })
      .limit(12),
    client.from("territories").select("config").eq("id", territoryId).maybeSingle(),
  ]);

  const sources = sourcesRes.data ?? [];
  const candidates = candidatesRes.data ?? [];
  const events = eventsRes.filter((e) => !e.archived);

  const autoActive = sources.filter((s) => s.status === "active" && s.acquisition_mode === "automatic");
  const radarConnectors = autoActive.filter((s) => String(s.connector ?? "").startsWith("rss-generic") || s.connector === "ics-generic");

  const candByStatus = countBy(candidates, (c) => String(c.status));
  const promoted = candidates.filter((c) => c.promoted_source_id).length;

  const review = countBy(events, (e) => String(e.review_status ?? "unknown"));
  const onMap60 = events.filter(
    (e) =>
      e.review_status === "approved" &&
      e.verified &&
      Number.isFinite(e.lat) &&
      Number.isFinite(e.lng) &&
      isEventVisibleInRange(e as Parameters<typeof isEventVisibleInRange>[0], "60"),
  ).length;

  const horizon =
    territoryRes.data?.config &&
    typeof territoryRes.data.config === "object" &&
    "collect_horizon_days" in (territoryRes.data.config as object)
      ? Number((territoryRes.data.config as { collect_horizon_days?: number }).collect_horizon_days)
      : 60;

  const lastRadar = radarRes.data?.[0];

  console.log(`=== Atlas funnel — ${territoryId} ===`);
  console.log(`Finestra eventi configurata: ${horizon} giorni`);
  console.log("");
  console.log("Fonti");
  console.log(`  automatiche attive: ${autoActive.length} (di cui Radar generiche: ${radarConnectors.length})`);
  console.log(`  totale territorio: ${sources.length}`);
  console.log("");
  console.log("Radar / candidati");
  console.log(`  candidati per stato: ${fmtCounts(candByStatus)}`);
  console.log(`  collegati a sources: ${promoted}`);
  if (lastRadar) {
    console.log(
      `  ultimo run: ${lastRadar.started_at} — ${lastRadar.status}, +${lastRadar.candidates_upserted} candidati`,
    );
  }
  console.log("");
  console.log("Eventi (non archiviati)");
  console.log(`  per revisione: ${fmtCounts(review)}`);
  console.log(`  visibili mappa (60g, approvati+verificati+pin): ${onMap60}`);
  console.log("");
  console.log("Ultimi sync (tutte le fonti)");
  for (const log of syncRes.data ?? []) {
    console.log(
      `  ${log.started_at?.slice(0, 16)} ${log.source_id}: ${log.status} trovati=${log.events_found} inseriti=${log.events_inserted}`,
    );
  }
}

function countBy<T>(rows: T[], keyFn: (row: T) => string): Map<string, number> {
  const map = new Map<string, number>();
  for (const row of rows) {
    const k = keyFn(row);
    map.set(k, (map.get(k) ?? 0) + 1);
  }
  return map;
}

function fmtCounts(map: Map<string, number>): string {
  return [...map.entries()].map(([k, v]) => `${k}=${v}`).join(", ") || "(nessuno)";
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});