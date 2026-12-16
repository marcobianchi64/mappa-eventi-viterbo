import type { UtilitySyncSnapshot } from "./atlas-utility-sync.js";

export function utilityTodayRome(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });
}

/** Unisce snapshot statico (GitHub Pages) e remoto (Supabase), preferendo turni farmacia di oggi. */
export function mergeUtilitySnapshots(
  staticSnap: UtilitySyncSnapshot | null,
  remoteSnap: UtilitySyncSnapshot | null,
): UtilitySyncSnapshot | null {
  if (!staticSnap && !remoteSnap) return null;
  if (!staticSnap) return remoteSnap;
  if (!remoteSnap) return staticSnap;

  const today = utilityTodayRome();
  const pharmacies = pickPharmacySection(staticSnap, remoteSnap, today);
  const cinema = pickCinemaSection(staticSnap, remoteSnap);
  const syncedAt =
    new Date(remoteSnap.syncedAt).getTime() >= new Date(staticSnap.syncedAt).getTime()
      ? remoteSnap.syncedAt
      : staticSnap.syncedAt;

  return {
    editionId: remoteSnap.editionId || staticSnap.editionId,
    territoryId: remoteSnap.territoryId || staticSnap.territoryId,
    syncedAt,
    pharmacies,
    cinema,
    coverage: remoteSnap.coverage ?? staticSnap.coverage,
    operationalAlerts: remoteSnap.operationalAlerts ?? staticSnap.operationalAlerts,
  };
}

function pickPharmacySection(
  a: UtilitySyncSnapshot,
  b: UtilitySyncSnapshot,
  today: string,
): UtilitySyncSnapshot["pharmacies"] {
  const da = a.pharmacies.dutyDate ?? "";
  const db = b.pharmacies.dutyDate ?? "";
  if (db === today) return b.pharmacies;
  if (da === today) return a.pharmacies;
  if (db > da) return b.pharmacies;
  if (da > db) return a.pharmacies;
  return b.pharmacies.items.length >= a.pharmacies.items.length ? b.pharmacies : a.pharmacies;
}

function pickCinemaSection(
  a: UtilitySyncSnapshot,
  b: UtilitySyncSnapshot,
): UtilitySyncSnapshot["cinema"] {
  const ta = Date.parse(a.syncedAt);
  const tb = Date.parse(b.syncedAt);
  const newer = tb >= ta ? b : a;
  const older = tb >= ta ? a : b;
  const newerFilms = newer.cinema.items.length;
  if (newerFilms > 0) return newer.cinema;
  return older.cinema.items.length > 0 ? older.cinema : newer.cinema;
}

export interface UtilitySnapshotPublishMergeOptions {
  /** Farmacie lette con successo da Pagine Gialle in questo sync (non snapshot stale). */
  pharmacyLiveFetch: boolean;
  /** Cinema letto con successo da MYmovies in questo sync (non snapshot stale). */
  cinemaLiveFetch: boolean;
}

/** Merge per scrittura su Supabase: non sovrascrive turni freschi con dati stale né congela alert/coverage. */
export function mergeUtilitySnapshotsForPublish(
  local: UtilitySyncSnapshot,
  remote: UtilitySyncSnapshot | null,
  options: UtilitySnapshotPublishMergeOptions,
): UtilitySyncSnapshot {
  if (!remote) return local;

  const today = utilityTodayRome();
  let pharmacies: UtilitySyncSnapshot["pharmacies"];
  if (options.pharmacyLiveFetch && local.pharmacies.items.length > 0) {
    const localDuty = local.pharmacies.dutyDate ?? "";
    const remoteDuty = remote.pharmacies.dutyDate ?? "";
    if (localDuty >= remoteDuty) {
      pharmacies = local.pharmacies;
    } else {
      pharmacies = remote.pharmacies;
    }
  } else {
    pharmacies = pickPharmacySection(local, remote, today);
  }

  const localHasFreshSection = options.pharmacyLiveFetch || options.cinemaLiveFetch;
  let cinema: UtilitySyncSnapshot["cinema"];
  if (options.cinemaLiveFetch && local.cinema.items.length > 0) {
    cinema = pickCinemaSection(local, remote);
  } else {
    cinema = pickCinemaSection(remote, local);
  }

  return {
    editionId: local.editionId || remote.editionId,
    territoryId: local.territoryId || remote.territoryId,
    syncedAt: localHasFreshSection
      ? new Date(local.syncedAt).getTime() >= new Date(remote.syncedAt).getTime()
        ? local.syncedAt
        : remote.syncedAt
      : remote.syncedAt,
    pharmacies,
    cinema,
    coverage: local.coverage,
    operationalAlerts: local.operationalAlerts,
  };
}