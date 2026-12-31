#!/usr/bin/env node
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import {
  applyPublicationStorageFields,
  isEditorialProseDescription,
  isIntermediaryEventUrl,
  isIntermediaryImageUrl,
  type AtlasEvent,
} from "@atlas/core";
import { runCli } from "./cli-exit.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, "../.env") });

const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceRoleKey) {
  console.error("Richiesti SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY in packages/collector/.env");
  process.exit(1);
}

runCli(async () => {
  const client = createClient(url, serviceRoleKey);
  const { data, error } = await client.from("events").select("*").eq("archived", false);

  if (error) throw new Error(error.message);

  const rows = (data ?? []) as AtlasEvent[];
  let updated = 0;

  for (const row of rows) {
    const needsFix =
      isIntermediaryEventUrl(row.event_url) ||
      isIntermediaryImageUrl(row.image_url) ||
      (row.description?.includes("Segnalazione editoriale") ?? false) ||
      isEditorialProseDescription(row.description);

    if (!needsFix) continue;

    const next = applyPublicationStorageFields(row);
    const patch = {
      event_url: next.event_url,
      image_url: next.image_url,
      description: next.description,
    };

    if (
      patch.event_url === row.event_url &&
      patch.image_url === row.image_url &&
      patch.description === row.description
    ) {
      continue;
    }

    const { error: upError } = await client.from("events").update(patch).eq("date_event", row.date_event);
    if (upError) {
      console.error(row.title?.slice(0, 40), upError.message);
      continue;
    }
    updated += 1;
  }

  console.log(`Eventi aggiornati (vista pubblica conforme): ${updated}`);
});