import {
  ATLAS_EDITION,
  ATLAS_EDITION_UTILITY_SERVICE_IDS,
  ATLAS_UTILITY_SERVICE_CATALOG,
  attachPharmacyPlaceIds,
  buildCinemaVenues,
  checkCinemaCoverage,
  coverageToAlerts,
  mergeCinemaVenuesWithRegistry,
  resolveUtilityServiceUrl,
  type AtlasEdition,
  type AtlasUtilityServiceKind,
  type UtilitySyncSnapshot,
} from "@atlas/core";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fetchHtml } from "../connectors/fetch-html.js";
import { getUtilityDutyDate, parsePharmaciesFromPagineGialle } from "./parse-pharmacies.js";
import { fetchMergedCinemaListings } from "./fetch-cinema-listings.js";
import { UtilitySyncWriter } from "./persist.js";
import { publishPublicUtilitySnapshot } from "./publish-public-snapshot.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

export interface SyncUtilitiesOptions {
  edition?: AtlasEdition;
  outputPath?: string;
  persistence?: { supabaseUrl: string; serviceRoleKey: string };
  /** Se true, in caso di HTTP 403/timeout riusa l'ultimo snapshot su disco (utile in CI). */
  allowStaleFallback?: boolean;
}

async function loadExistingSnapshot(path: string): Promise<UtilitySyncSnapshot | null> {
  try {
    const raw = await readFile(path, "utf8");
    return JSON.parse(raw) as UtilitySyncSnapshot;
  } catch {
    return null;
  }
}

/** Solo cinema: GitHub non blocca MYmovies; farmacie no (Pagine Gialle 403). */
function cinemaStaleFallbackEnabled(options: SyncUtilitiesOptions): boolean {
  if (options.allowStaleFallback === false) return false;
  if (options.allowStaleFallback === true) return true;
  return process.env.ATLAS_UTILITY_ALLOW_STALE === "1" || process.env.GITHUB_ACTIONS === "true";
}

function resolveEditionServiceUrl(
  edition: AtlasEdition,
  kind: AtlasUtilityServiceKind,
): string | null {
  const ids =
    ATLAS_EDITION_UTILITY_SERVICE_IDS[edition.id] ??
    ATLAS_EDITION_UTILITY_SERVICE_IDS.default ??
    [];
  const catalog = new Map(ATLAS_UTILITY_SERVICE_CATALOG.map((service) => [service.id, service]));

  for (const id of ids) {
    const definition = catalog.get(id);
    if (!definition || definition.kind !== kind) continue;
    const url = resolveUtilityServiceUrl(definition, edition);
    if (url) return url;
  }

  return null;
}

function resolveEditionServiceUrlById(edition: AtlasEdition, serviceId: string): string | null {
  const definition = ATLAS_UTILITY_SERVICE_CATALOG.find((service) => service.id === serviceId);
  if (!definition) return null;
  return resolveUtilityServiceUrl(definition, edition);
}

function defaultOutputPath(editionId: string): string {
  return resolve(__dirname, `../../../../apps/web/public/data/utilities/${editionId}.json`);
}

export async function syncUtilities(options: SyncUtilitiesOptions = {}): Promise<UtilitySyncSnapshot> {
  const edition = options.edition ?? ATLAS_EDITION;
  const pharmacyUrl = resolveEditionServiceUrl(edition, "pharmacy_duty");
  const cinemaUrl = resolveEditionServiceUrl(edition, "cinema_listings");
  const comingSoonCinemaUrl = resolveEditionServiceUrlById(
    edition,
    "cinema-listings-comingsoon-province",
  );

  if (!pharmacyUrl) {
    throw new Error(`URL farmacie non configurato per edizione ${edition.id}`);
  }
  if (!cinemaUrl) {
    throw new Error(`URL cinema non configurato per edizione ${edition.id}`);
  }

  const outputPath = options.outputPath ?? defaultOutputPath(edition.id);
  const existing = await loadExistingSnapshot(outputPath);
  const allowCinemaStale = cinemaStaleFallbackEnabled(options);

  console.log(`→ Farmacie (${edition.id}): ${pharmacyUrl}`);
  let pharmaciesBlock = existing?.pharmacies;
  let pharmacyStale = false;
  let pharmacyLiveFetch = false;
  const todayDuty = getUtilityDutyDate();
  try {
    const pharmacyHtml = await fetchHtml(pharmacyUrl, { retries: 2 });
    const dutyDate = getUtilityDutyDate();
    const pharmacies = attachPharmacyPlaceIds(parsePharmaciesFromPagineGialle(pharmacyHtml, dutyDate));
    console.log(`  ${pharmacies.length} farmacie di turno per il ${dutyDate} (Pagine Gialle OK)`);
    if (pharmacies.length === 0) {
      if (existing?.pharmacies?.items?.length) {
        pharmacyStale = (existing.pharmacies.dutyDate ?? "") !== todayDuty;
        pharmaciesBlock = existing.pharmacies;
        console.warn("  ⚠ Farmacie: parse vuoto; conservo ultimo snapshot su disco.");
      } else {
        throw new Error(`Parse farmacie vuoto per il ${dutyDate}`);
      }
    } else {
      pharmacyLiveFetch = true;
      pharmaciesBlock = {
        sourceUrl: pharmacyUrl,
        sourceLabel: "Pagine Gialle",
        dutyDate,
        fetchedAt: new Date().toISOString(),
        consult: existing?.pharmacies?.consult,
        items: pharmacies,
      };
    }
  } catch (error) {
    if (existing?.pharmacies?.items?.length) {
      pharmacyStale = (existing.pharmacies.dutyDate ?? "") !== todayDuty;
      pharmaciesBlock = existing.pharmacies;
      console.warn(
        `  ⚠ Farmacie: fetch fallito (${(error as Error).message}); conservo ultimo turno (${existing.pharmacies.dutyDate ?? "?"}).`,
      );
    } else {
      throw error;
    }
  }

  console.log(
    `→ Cinema (${edition.id}): ${cinemaUrl}${comingSoonCinemaUrl ? ` + ${comingSoonCinemaUrl}` : ""}`,
  );
  let cinema = existing?.cinema.items ?? [];
  let venues =
    existing?.cinema.venues ??
    mergeCinemaVenuesWithRegistry(buildCinemaVenues(cinema));
  let cinemaSourceLabel = existing?.cinema.sourceLabel ?? "MYmovies";
  let cinemaStale = false;
  let cinemaLiveFetch = false;
  try {
    const merged = await fetchMergedCinemaListings({
      mymoviesUrl: cinemaUrl,
      comingSoonProvinceUrl: comingSoonCinemaUrl ?? undefined,
    });
    cinema = merged.films;
    cinemaSourceLabel = merged.sourceLabels.length ? merged.sourceLabels.join(" · ") : "MYmovies";
    const rawVenues = buildCinemaVenues(cinema);
    venues = mergeCinemaVenuesWithRegistry(rawVenues);
    cinemaLiveFetch = cinema.length > 0;
    const withShowtimes = venues.filter((venue) => venue.films.length > 0).length;
    console.log(
      `  ${cinema.length} film · ${withShowtimes} sale con orari (fonti: ${cinemaSourceLabel || "—"})`,
    );
  } catch (error) {
    if (allowCinemaStale && existing?.cinema?.items?.length) {
      cinemaStale = true;
      cinema = existing.cinema.items;
      venues =
        existing.cinema.venues ??
        mergeCinemaVenuesWithRegistry(buildCinemaVenues(cinema));
      cinemaSourceLabel = existing.cinema.sourceLabel ?? cinemaSourceLabel;
      console.warn(
        `  ⚠ Cinema: fetch fallito (${(error as Error).message}); uso snapshot del ${existing.syncedAt}`,
      );
    } else {
      throw error;
    }
  }

  const cinemaCoverage = checkCinemaCoverage(venues);
  let operationalAlerts = coverageToAlerts(cinemaCoverage);
  if (pharmacyStale) {
    operationalAlerts = [
      ...operationalAlerts,
      {
        alertType: "stale_data",
        severity: "warning",
        title: "Turno farmacie non aggiornato",
        message: `Ultimo turno disponibile: ${pharmaciesBlock.dutyDate ?? "?"}. Esegui sync da PC residenziale o attendi snapshot Supabase.`,
        territoryId: edition.territoryId,
      },
    ];
  }
  if (cinemaStale) {
    operationalAlerts = [
      ...operationalAlerts,
      {
        alertType: "stale_data",
        severity: "warning",
        title: "Programmazione cinema non aggiornata",
        message: "MYmovies non raggiungibile: uso ultimo programma salvato.",
        territoryId: edition.territoryId,
      },
    ];
  }
  if (cinemaCoverage.missing.length > 0) {
    console.warn(
      `  ⚠ Copertura cinema: ${cinemaCoverage.found}/${cinemaCoverage.expected} sale con dati`,
    );
    for (const gap of cinemaCoverage.missing) {
      console.warn(`    · ${gap.placeName} (${gap.municipality ?? "?"}) — ${gap.reason}`);
    }
  }

  if (!pharmaciesBlock?.items?.length) {
    throw new Error("Nessun dato farmacie disponibile (fetch fallito e nessuno snapshot precedente)");
  }

  const municipalitySlug = edition.geo?.municipalitySlug ?? edition.id;
  const snapshot: UtilitySyncSnapshot = {
    editionId: edition.id,
    territoryId: edition.territoryId,
    syncedAt: pharmacyLiveFetch
      ? new Date().toISOString()
      : (existing?.syncedAt ?? new Date().toISOString()),
    pharmacies: {
      ...pharmaciesBlock,
      sourceUrl: pharmacyUrl,
      sourceLabel: "Pagine Gialle",
      fetchedAt: pharmacyLiveFetch
        ? pharmaciesBlock.fetchedAt ?? new Date().toISOString()
        : pharmaciesBlock.fetchedAt ?? existing?.pharmacies?.fetchedAt,
      consult: pharmaciesBlock.consult ?? {
        all: pharmacyUrl,
        map: `https://www.paginegialle.it/mappa/farmacie-turno/${municipalitySlug}?rk=`,
      },
    },
    cinema: {
      sourceUrl: cinemaUrl,
      sourceLabel: cinemaSourceLabel,
      items: cinema,
      venues,
    },
    coverage: { cinema: cinemaCoverage },
    operationalAlerts,
  };

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
  console.log(`✓ Salvato ${outputPath}`);

  if (options.persistence) {
    const writerConfig = {
      url: options.persistence.supabaseUrl,
      serviceRoleKey: options.persistence.serviceRoleKey,
    };
    try {
      await new UtilitySyncWriter(writerConfig).persist(snapshot);
      await publishPublicUtilitySnapshot(snapshot, writerConfig, { pharmacyLiveFetch, cinemaLiveFetch });
      console.log("✓ Osservazioni, alert e snapshot pubblico utility su Supabase");
    } catch (error) {
      console.warn(
        `⚠ Supabase utility non aggiornato (${(error as Error).message}); snapshot locale comunque salvato.`,
      );
    }
  }

  return snapshot;
}
