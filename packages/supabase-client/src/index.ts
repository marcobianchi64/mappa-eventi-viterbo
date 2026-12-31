import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  isEventVisibleInRange,
  type AtlasEvent,
  type AtlasExperience,
  type AtlasPlaceStatus,
  type AtlasSource,
  type EventSubmissionInput,
  type EventSubmissionRecord,
  type ReviewStatus,
  type SourceInput,
  type UtilitySyncSnapshot,
  sanitizeEventForPublicDisplay,
} from "@atlas/core";

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

let client: SupabaseClient | null = null;

export function initSupabaseClient(config: SupabaseConfig): SupabaseClient {
  client = createClient(config.url, config.anonKey);
  return client;
}

export function getSupabaseClient(): SupabaseClient {
  if (!client) {
    throw new Error("Supabase non inizializzato. Chiama initSupabaseClient() all'avvio dell'app.");
  }
  return client;
}

export function resetSupabaseClient(): void {
  client = null;
}

// ---------------------------------------------------------------------------
// Eventi pubblici
// ---------------------------------------------------------------------------

export async function fetchVerifiedEvents(): Promise<AtlasEvent[]> {
  const supabase = getSupabaseClient();
  const pageSize = 1000;
  const all: AtlasEvent[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .eq("verified", true)
      .order("start_date", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) throw new Error(error.message);
    const batch = (data ?? []) as AtlasEvent[];
    all.push(...batch.filter((e) => e.archived !== true));
    if (batch.length < pageSize) break;
    offset += pageSize;
  }

  return all.map((event) => sanitizeEventForPublicDisplay(event));
}

export async function fetchEventById(id: string): Promise<AtlasEvent | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("date_event", id)
    .eq("verified", true)
    .maybeSingle();

  if (error) throw new Error(error.message);
  const event = (data as AtlasEvent | null) ?? null;
  if (event?.archived === true) return null;
  return event ? sanitizeEventForPublicDisplay(event) : null;
}

// ---------------------------------------------------------------------------
// Moderazione eventi
// ---------------------------------------------------------------------------

export async function fetchPendingEvents(): Promise<AtlasEvent[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("review_status", "pending")
    .order("start_date", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as AtlasEvent[];
}

export async function fetchAllEventsAdmin(limit = 5000): Promise<AtlasEvent[]> {
  const supabase = getSupabaseClient();
  const pageSize = 1000;
  const all: AtlasEvent[] = [];
  let offset = 0;

  while (all.length < limit) {
    const take = Math.min(pageSize, limit - all.length);
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .order("start_date", { ascending: false })
      .range(offset, offset + take - 1);

    if (error) throw new Error(error.message);
    const batch = (data ?? []) as AtlasEvent[];
    all.push(...batch);
    if (batch.length < take) break;
    offset += batch.length;
  }

  return all;
}

export async function createEventAdmin(
  event: Partial<AtlasEvent> & {
    title: string;
    category: string;
    start_date: string;
    lat: number;
    lng: number;
    source_id: string;
  },
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from("events").insert({
    ...event,
    verified: event.verified ?? true,
    review_status: event.review_status ?? "approved",
    archived: false,
  });

  if (error) throw new Error(error.message);
}

export async function updateEventReview(
  id: string,
  verified: boolean,
  reviewStatus: ReviewStatus,
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from("events")
    .update({ verified, review_status: reviewStatus })
    .eq("date_event", id);

  if (error) throw new Error(error.message);
}

export async function archiveEvent(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from("events").update({ archived: true }).eq("date_event", id);
  if (error) throw new Error(error.message);
}

// ---------------------------------------------------------------------------
// Segnalazioni utenti
// ---------------------------------------------------------------------------

export async function updateEventAdmin(id: string, patch: Partial<AtlasEvent>): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from("events").update(patch).eq("date_event", id);
  if (error) throw new Error(error.message);
}

export async function fetchVerifiedEventsAdmin(): Promise<AtlasEvent[]> {
  const supabase = getSupabaseClient();
  const pageSize = 1000;
  const all: AtlasEvent[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .eq("verified", true)
      .eq("archived", false)
      .order("start_date", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) throw new Error(error.message);
    const batch = (data ?? []) as AtlasEvent[];
    all.push(...batch);
    if (batch.length < pageSize) break;
    offset += pageSize;
  }

  return all;
}

export async function submitUserReport(
  input: EventSubmissionInput & { reference_code?: string },
): Promise<{ reference_code: string }> {
  const supabase = getSupabaseClient();
  const reference_code = input.reference_code ?? generateRef();
  const { error } = await supabase.from("event_submissions").insert({
    ...input,
    reference_code,
    status: "pending",
  });

  if (error) throw new Error(error.message);
  return { reference_code };
}

function generateRef(): string {
  const ymd = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `ATL-${ymd}-${rand}`;
}

export async function fetchPendingSubmissions(): Promise<EventSubmissionRecord[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("event_submissions")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as EventSubmissionRecord[];
}

export async function updateSubmissionStatus(
  id: string,
  status: EventSubmissionRecord["status"],
  reviewNotes?: string,
  duplicateOfEventId?: string,
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from("event_submissions")
    .update({
      status,
      review_notes: reviewNotes ?? null,
      duplicate_of_event_id: duplicateOfEventId ?? null,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) throw new Error(error.message);
}

export async function approveSubmissionAsEvent(
  submission: EventSubmissionRecord,
  sourceId = "src-user-reports",
): Promise<void> {
  const supabase = getSupabaseClient();

  const { error: eventError } = await supabase.from("events").insert({
    title: submission.title,
    category: submission.category,
    start_date: submission.start_date,
    end_date: submission.end_date,
    venue: submission.venue,
    event_url: submission.event_url,
    image_url: submission.image_url,
    description: submission.description,
    lat: submission.lat,
    lng: submission.lng,
    verified: true,
    review_status: "approved",
    source_id: sourceId,
    territory_id: submission.territory_id ?? "IT-VT",
    archived: false,
  });

  if (eventError) throw new Error(eventError.message);

  await updateSubmissionStatus(submission.id, "approved", "Pubblicato da segnalazione");
}

// ---------------------------------------------------------------------------
// Fonti
// ---------------------------------------------------------------------------

export async function fetchSources(): Promise<AtlasSource[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("sources")
    .select("*")
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as AtlasSource[];
}

export async function createSource(input: SourceInput): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from("sources").insert({
    ...input,
    status: input.status ?? "active",
    update_frequency: input.update_frequency ?? "daily",
  });

  if (error) throw new Error(error.message);
}

export async function updateSource(id: string, patch: Partial<SourceInput>): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from("sources").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

export interface AtlasFunnelSummary {
  territory_id: string;
  collect_horizon_days: number;
  sources_automatic_active: number;
  sources_radar_generic: number;
  candidates_by_status: Record<string, number>;
  candidates_promoted: number;
  events_on_map_60d: number;
  events_pending_review: number;
  last_radar_at: string | null;
}

async function fetchTerritoryEventsForFunnel(
  supabase: SupabaseClient,
  territoryId: string,
): Promise<AtlasEvent[]> {
  const pageSize = 1000;
  const maxRows = 15_000;
  const all: AtlasEvent[] = [];
  let offset = 0;

  while (all.length < maxRows) {
    const take = Math.min(pageSize, maxRows - all.length);
    const { data, error } = await supabase
      .from("events")
      .select("review_status,verified,archived,lat,lng,start_date,end_date")
      .eq("territory_id", territoryId)
      .order("start_date", { ascending: false })
      .range(offset, offset + take - 1);
    if (error) throw new Error(error.message);
    const batch = (data ?? []) as AtlasEvent[];
    all.push(...batch);
    if (batch.length < take) break;
    offset += batch.length;
  }
  return all;
}

/** Metriche binario automatico + Radar per Dashboard admin (pilota / multiprovincia). */
export async function fetchAtlasFunnelSummary(
  territoryId = "IT-VT",
): Promise<AtlasFunnelSummary> {
  const supabase = getSupabaseClient();

  const [sourcesRes, candRes, eventsRes, radarRes, terrRes] = await Promise.all([
    supabase
      .from("sources")
      .select("id,status,acquisition_mode,connector")
      .eq("territory_id", territoryId),
    supabase.from("source_candidates").select("status,promoted_source_id").eq("territory_id", territoryId),
    fetchTerritoryEventsForFunnel(supabase, territoryId),
    supabase
      .from("radar_runs")
      .select("started_at")
      .eq("territory_id", territoryId)
      .order("started_at", { ascending: false })
      .limit(1),
    supabase.from("territories").select("config").eq("id", territoryId).maybeSingle(),
  ]);

  if (sourcesRes.error) throw new Error(sourcesRes.error.message);
  if (candRes.error) throw new Error(candRes.error.message);

  const sources = sourcesRes.data ?? [];
  const autoActive = sources.filter((s) => s.status === "active" && s.acquisition_mode === "automatic");
  const radarGeneric = autoActive.filter(
    (s) => s.connector === "rss-generic" || s.connector === "ics-generic",
  );

  const candidates_by_status: Record<string, number> = {};
  let candidates_promoted = 0;
  for (const c of candRes.data ?? []) {
    const st = String(c.status ?? "unknown");
    candidates_by_status[st] = (candidates_by_status[st] ?? 0) + 1;
    if (c.promoted_source_id) candidates_promoted += 1;
  }

  const events = eventsRes.filter((e) => !e.archived) as AtlasEvent[];
  const events_pending_review = events.filter((e) => e.review_status === "pending").length;
  const events_on_map_60d = events.filter(
    (e) =>
      e.review_status === "approved" &&
      e.verified &&
      Number.isFinite(e.lat) &&
      Number.isFinite(e.lng) &&
      isEventVisibleInRange(e, "60"),
  ).length;

  const cfg = terrRes.data?.config as { collect_horizon_days?: number } | undefined;
  const collect_horizon_days =
    cfg?.collect_horizon_days && Number.isFinite(cfg.collect_horizon_days)
      ? cfg.collect_horizon_days
      : 60;

  return {
    territory_id: territoryId,
    collect_horizon_days,
    sources_automatic_active: autoActive.length,
    sources_radar_generic: radarGeneric.length,
    candidates_by_status,
    candidates_promoted,
    events_on_map_60d,
    events_pending_review,
    last_radar_at: radarRes.data?.[0]?.started_at ?? null,
  };
}

// ---------------------------------------------------------------------------
// Control Center — affidabilità dati
// ---------------------------------------------------------------------------

export type OperationalAlertStatus = "open" | "acknowledged" | "resolved" | "dismissed";

export interface OperationalAlert {
  id: string;
  alert_type: string;
  severity: "info" | "warning" | "critical";
  territory_id?: string | null;
  place_id?: string | null;
  title: string;
  message: string;
  consecutive_misses: number;
  last_seen_at: string;
  status: OperationalAlertStatus;
}

export async function fetchOperationalAlerts(
  statuses: OperationalAlertStatus[] = ["open", "acknowledged"],
): Promise<OperationalAlert[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("operational_alerts")
    .select("*")
    .in("status", statuses)
    .order("last_seen_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return (data ?? []) as OperationalAlert[];
}

export async function updateOperationalAlertStatus(
  id: string,
  status: OperationalAlertStatus,
): Promise<void> {
  const supabase = getSupabaseClient();
  const patch = {
    status,
    resolved_at: status === "resolved" || status === "dismissed" ? new Date().toISOString() : null,
  };
  const { error } = await supabase.from("operational_alerts").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

export interface AtlasPlaceAdmin {
  id: string;
  name: string;
  place_type: string;
  territory_id: string;
  municipality?: string | null;
  address?: string | null;
  status: AtlasPlaceStatus;
  primary_source_id?: string | null;
  registry_source?: string | null;
  registry_observed_at?: string | null;
  screen_count?: number | null;
  notes?: string | null;
}

export async function fetchPlacesAdmin(): Promise<AtlasPlaceAdmin[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("places")
    .select("*")
    .order("place_type", { ascending: true })
    .order("municipality", { ascending: true })
    .order("name", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as AtlasPlaceAdmin[];
}

export async function updatePlaceStatus(id: string, status: AtlasPlaceStatus): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from("places").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
}

export type OrganizerOutreachStatus =
  | "listed"
  | "queued"
  | "contacted"
  | "responded"
  | "partner"
  | "opted_out"
  | "invalid";

export interface AtlasOrganizer {
  id: string;
  kind: string;
  name: string;
  municipality: string;
  province_code: string;
  territory_id: string | null;
  address: string | null;
  email: string | null;
  website_url: string | null;
  outreach_status: OrganizerOutreachStatus;
  source_key: string;
  source_row_number: number | null;
  notes: string | null;
}

export async function fetchOrganizersAdmin(): Promise<AtlasOrganizer[]> {
  const supabase = getSupabaseClient();
  const pageSize = 500;
  const all: AtlasOrganizer[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from("organizers")
      .select(
        "id, kind, name, municipality, province_code, territory_id, address, email, website_url, outreach_status, source_key, source_row_number, notes",
      )
      .order("province_code", { ascending: true })
      .order("municipality", { ascending: true })
      .order("name", { ascending: true })
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) throw new Error(error.message);
    const batch = (data ?? []) as AtlasOrganizer[];
    all.push(...batch);
    if (batch.length < pageSize) break;
    offset += pageSize;
  }

  return all;
}

export async function updateOrganizerOutreachStatus(
  id: string,
  status: OrganizerOutreachStatus,
): Promise<void> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("organizers")
    .update({ outreach_status: status })
    .eq("id", id)
    .select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) {
    throw new Error("Aggiornamento non applicato. Verifica di essere loggato nel Control Center.");
  }
}

export async function fetchExperiencesAdmin(): Promise<AtlasExperience[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("experiences")
    .select("*")
    .order("experience_type", { ascending: true })
    .order("municipality", { ascending: true })
    .order("title", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as AtlasExperience[];
}

export async function fetchVerifiedExperiences(): Promise<AtlasExperience[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("experiences")
    .select("*")
    .in("status", ["active", "seasonal"])
    .order("title", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as AtlasExperience[];
}

export async function createExperienceAdmin(
  experience: Omit<AtlasExperience, "id" | "created_at" | "updated_at">,
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from("experiences").insert({
    ...experience,
    territory_id: experience.territory_id ?? "IT-VT",
  });
  if (error) throw new Error(error.message);
}

export async function updateExperienceAdmin(
  id: string,
  patch: Partial<AtlasExperience>,
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from("experiences").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function updateExperienceStatus(id: string, status: AtlasPlaceStatus): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from("experiences").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
}

// ---------------------------------------------------------------------------
// Auth admin
// ---------------------------------------------------------------------------

export async function signInWithOtp(email: string, redirectTo: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: redirectTo },
  });
  if (error) throw new Error(error.message);
}

export async function getSession() {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error(error.message);
  return data.session;
}

// ---------------------------------------------------------------------------
// Snapshot utilità (farmacie + cinema)
// ---------------------------------------------------------------------------

export async function fetchUtilityEditionSnapshot(
  editionId: string,
): Promise<UtilitySyncSnapshot | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("utility_edition_snapshots")
    .select("snapshot")
    .eq("edition_id", editionId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data?.snapshot) return null;
  return data.snapshot as UtilitySyncSnapshot;
}

/** @deprecated Usa submitUserReport — mantenuto per compatibilità legacy */
export async function submitEvent(event: {
  title: string;
  category: string;
  start_date: string;
  end_date?: string | null;
  venue?: string | null;
  event_url?: string | null;
  image_url?: string | null;
  description?: string | null;
  lat: number;
  lng: number;
}): Promise<void> {
  await submitUserReport({
    ...event,
    category: event.category as EventSubmissionInput["category"],
    contact: "legacy@atlas.local",
    contact_type: "other",
    territory_id: "IT-VT",
  });
}
