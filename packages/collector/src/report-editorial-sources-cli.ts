#!/usr/bin/env node
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { isHttpUrl, isIntermediaryEventUrl, isIntermediaryImageUrl, type AtlasEvent } from "@atlas/core";
import { runCli } from "./cli-exit.js";

const EDITORIAL_SOURCE_IDS = ["src-viterbotoday", "src-tusciaup"] as const;

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, "../.env") });

const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceRoleKey) {
  console.error("Richiesti SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY in packages/collector/.env");
  process.exit(1);
}

function pct(part: number, total: number): string {
  if (total === 0) return "0%";
  return `${Math.round((part / total) * 100)}%`;
}

runCli(async () => {
  const client = createClient(url, serviceRoleKey);
  const { data, error } = await client
    .from("events")
    .select("source_id,title,event_url,image_url,description,archived,verified")
    .in("source_id", [...EDITORIAL_SOURCE_IDS]);

  if (error) throw new Error(error.message);

  const rows = (data ?? []) as (AtlasEvent & { source_id: string })[];
  const active = rows.filter((e) => !e.archived);

  console.log("=== Report fonti editoriali (ViterboToday + TusciaUp) ===\n");
  for (const sourceId of EDITORIAL_SOURCE_IDS) {
    const subset = active.filter((e) => e.source_id === sourceId);
    const withImg = subset.filter((e) => isHttpUrl(e.image_url));
    const editorialImg = withImg.filter((e) => isIntermediaryImageUrl(e.image_url));
    const editorialUrl = subset.filter((e) => isIntermediaryEventUrl(e.event_url));
    const longDesc = subset.filter((e) => (e.description?.length ?? 0) > 120);

    console.log(sourceId);
    console.log(`  eventi attivi:              ${subset.length}`);
    console.log(`  event_url su testata:       ${editorialUrl.length} (${pct(editorialUrl.length, subset.length)})`);
    console.log(`  con image_url:              ${withImg.length}`);
    console.log(`  image_url host testata:     ${editorialImg.length} (${pct(editorialImg.length, subset.length)})`);
    console.log(`  descrizione lunga (>120c):  ${longDesc.length}`);
    console.log("");
  }

  console.log(
    "Interpretazione: «image_url host testata» = locandina ancora sul CDN del giornale (da riallineare con collect dopo PR origine).",
  );
  console.log("Dopo enrich: ideale = image_url solo da pagina organizzatore o assente (minimale).");
});