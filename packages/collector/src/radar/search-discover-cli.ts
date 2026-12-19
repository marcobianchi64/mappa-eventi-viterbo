#!/usr/bin/env node
import "../node-websocket-shim.js";
import { config } from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runRadarSearchDiscover } from "./search-discover.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, "../../.env") });

const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const apiKey = process.env.PERPLEXITY_API_KEY;
const territoryId = process.env.ATLAS_TERRITORY_ID ?? "IT-VT";

if (!url || !serviceRoleKey) {
  console.error("Variabili richieste: SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

if (!apiKey) {
  console.log("PERPLEXITY_API_KEY assente — ricerca web AI saltata (ok in locale).");
  process.exit(0);
}

const horizonDays = Number(process.env.ATLAS_COLLECT_HORIZON_DAYS ?? "60");

console.log(`Atlas Radar — ricerca web (${territoryId})`);

runRadarSearchDiscover({
  supabaseUrl: url,
  serviceRoleKey,
  perplexityApiKey: apiKey,
  territoryId,
  horizonDays: Number.isFinite(horizonDays) ? horizonDays : 60,
})
  .then((result) => {
    console.log("\n=== Radar search (AI → URL) ===");
    console.log(`Query: ${result.queries}, URL unici: ${result.urlsFound}, candidati upsert: ${result.candidatesUpserted}`);
    if (result.errors.length) {
      console.warn("Avvisi:", result.errors.slice(0, 10).join(" | "));
    }
  })
  .catch((error) => {
    console.error("Errore:", error);
    process.exit(1);
  });