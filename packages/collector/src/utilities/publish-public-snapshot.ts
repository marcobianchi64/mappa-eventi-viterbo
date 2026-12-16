import { createClient } from "@supabase/supabase-js";
import {
  mergeUtilitySnapshotsForPublish,
  type UtilitySnapshotPublishMergeOptions,
  type UtilitySyncSnapshot,
} from "@atlas/core";

export async function publishPublicUtilitySnapshot(
  snapshot: UtilitySyncSnapshot,
  config: { url: string; serviceRoleKey: string },
  publishOptions: UtilitySnapshotPublishMergeOptions,
): Promise<void> {
  const client = createClient(config.url, config.serviceRoleKey);

  const { data: existingRow, error: loadError } = await client
    .from("utility_edition_snapshots")
    .select("snapshot")
    .eq("edition_id", snapshot.editionId)
    .maybeSingle();

  if (loadError) throw new Error(`utility_edition_snapshots read: ${loadError.message}`);

  const remoteSnap = (existingRow?.snapshot as UtilitySyncSnapshot | null | undefined) ?? null;
  const merged = mergeUtilitySnapshotsForPublish(snapshot, remoteSnap, publishOptions);

  const { error } = await client.from("utility_edition_snapshots").upsert(
    {
      edition_id: merged.editionId,
      territory_id: merged.territoryId,
      snapshot: merged,
      pharmacy_duty_date: merged.pharmacies.dutyDate ?? null,
      synced_at: merged.syncedAt,
    },
    { onConflict: "edition_id" },
  );
  if (error) throw new Error(`utility_edition_snapshots: ${error.message}`);
  console.log(`✓ Snapshot pubblico su Supabase (${merged.editionId}, turno ${merged.pharmacies.dutyDate ?? "?"})`);
}