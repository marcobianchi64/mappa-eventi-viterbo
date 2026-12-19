#!/usr/bin/env node
import "../node-websocket-shim.js";
import { config } from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServiceClient, loadTerritoryRadarConfig } from "./territory-config.js";
import { probeCandidateUrl } from "./probe.js";
import { probeAndPromoteCandidates } from "./promote.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, "../../.env") });

const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const territoryId = process.env.ATLAS_TERRITORY_ID ?? "IT-VT";

if (!url || !serviceRoleKey) {
  console.error("Variabili richieste: SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const limit = Number(process.env.ATLAS_RADAR_PROMOTE_LIMIT ?? "25");

console.log(`Atlas Radar — probe + auto-attivazione (${territoryId})`);

const client = createServiceClient(url, serviceRoleKey);

loadTerritoryRadarConfig(client, territoryId)
  .then((cfg) =>
    probeAndPromoteCandidates({
      client,
      territoryId,
      horizonDays: cfg.collect_horizon_days,
      limit: Number.isFinite(limit) ? limit : 25,
      probeFn: probeCandidateUrl,
    }),
  )
  .then((result) => {
    console.log("\n=== Radar attivazione fonti ===");
    console.log(`Probe: ${result.probed}, promosse: ${result.promoted}, saltate: ${result.skipped}`);
    if (result.errors.length) {
      console.warn("Avvisi:", result.errors.slice(0, 10).join(" | "));
    }
  })
  .catch((error) => {
    console.error("Errore:", error);
    process.exit(1);
  });