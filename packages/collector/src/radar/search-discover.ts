import { createClient } from "@supabase/supabase-js";
import { buildTerritorySearchQueries } from "./search-queries.js";

export interface RadarSearchDiscoverOptions {
  supabaseUrl: string;
  serviceRoleKey: string;
  perplexityApiKey: string;
  territoryId: string;
  horizonDays?: number;
  maxResultsPerQuery?: number;
}

export interface RadarSearchDiscoverResult {
  queries: number;
  urlsFound: number;
  candidatesUpserted: number;
  errors: string[];
}

interface SearchHit {
  url: string;
  title: string;
  snippet: string;
}

const EVENT_PATH_RE =
  /(eventi|evento|sagre|sagra|calendario|manifestazioni|agenda|cosa-fare|in-programma|festival|concerto)/i;

const SKIP_HOST_RE = /(facebook\.com|instagram\.com|tiktok\.com|youtube\.com|google\.)/i;

/** Ricerca web → URL in `source_candidates` (senza pubblicare eventi dall'LLM). */
export async function runRadarSearchDiscover(
  options: RadarSearchDiscoverOptions,
): Promise<RadarSearchDiscoverResult> {
  const client = createClient(options.supabaseUrl, options.serviceRoleKey);
  const { data: terr } = await client
    .from("territories")
    .select("name")
    .eq("id", options.territoryId)
    .maybeSingle();

  const placeLabel = typeof terr?.name === "string" ? terr.name.trim() : "";
  const queries = buildTerritorySearchQueries(
    options.territoryId,
    options.horizonDays ?? 60,
    placeLabel || undefined,
  );
  const maxResults = options.maxResultsPerQuery ?? 12;
  const errors: string[] = [];
  const hits: SearchHit[] = [];

  for (const query of queries) {
    try {
      const batchHits = await perplexitySearch([query], options.perplexityApiKey, maxResults);
      hits.push(...batchHits);
    } catch (error) {
      errors.push(`search "${query.slice(0, 40)}…": ${(error as Error).message}`);
    }
  }

  const unique = dedupeHits(hits);
  let candidatesUpserted = 0;

  for (const hit of unique) {
    const score = scoreSearchUrl(hit.url, hit.title, hit.snippet);
    if (score < 2) continue;

    const { data: prior } = await client
      .from("source_candidates")
      .select("status,promoted_source_id,last_probed_at")
      .eq("url", hit.url)
      .maybeSingle();

    const locked =
      prior?.status === "promoted" ||
      prior?.status === "rejected" ||
      Boolean(prior?.promoted_source_id);

    const row: Record<string, unknown> = {
      url: hit.url,
      name: hit.title?.slice(0, 200) ?? null,
      territory_id: options.territoryId,
      discovered_from_url: "perplexity:search",
      metadata: {
        discovery: "ai_search",
        snippet: hit.snippet?.slice(0, 400),
        search_score: score,
      },
    };

    if (locked) {
      row.status = prior!.status;
      if (prior?.promoted_source_id) row.promoted_source_id = prior.promoted_source_id;
    } else {
      row.status = "new";
      if (!prior?.last_probed_at) row.probe_score = score;
    }

    const { error } = await client.from("source_candidates").upsert(row, { onConflict: "url" });
    if (error) {
      errors.push(`${hit.url}: ${error.message}`);
    } else {
      candidatesUpserted += 1;
    }
  }

  return {
    queries: queries.length,
    urlsFound: unique.length,
    candidatesUpserted,
    errors,
  };
}

async function perplexitySearch(
  queries: string[],
  apiKey: string,
  maxResults: number,
): Promise<SearchHit[]> {
  const res = await fetch("https://api.perplexity.ai/search", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: queries.length === 1 ? queries[0] : queries,
      max_results: maxResults,
      search_type: "fast",
      country: "IT",
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Perplexity Search HTTP ${res.status}: ${body.slice(0, 300)}`);
  }

  const json = (await res.json()) as Record<string, unknown>;
  const results = extractResultList(json);
  const out: SearchHit[] = [];

  for (const item of results) {
    const url = String(item.url ?? item.link ?? "").trim();
    if (!url.startsWith("http")) continue;
    out.push({
      url,
      title: String(item.title ?? ""),
      snippet: String(item.snippet ?? item.description ?? ""),
    });
  }

  return out;
}

function extractResultList(json: Record<string, unknown>): Record<string, unknown>[] {
  if (Array.isArray(json.results)) return json.results as Record<string, unknown>[];
  const data = json.data;
  if (Array.isArray(data)) return data as Record<string, unknown>[];
  return [];
}

function dedupeHits(hits: SearchHit[]): SearchHit[] {
  const seen = new Set<string>();
  const out: SearchHit[] = [];
  for (const hit of hits) {
    try {
      const norm = new URL(hit.url);
      norm.hash = "";
      const key = norm.toString();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ ...hit, url: key });
    } catch {
      continue;
    }
  }
  return out;
}

function scoreSearchUrl(url: string, title: string, snippet: string): number {
  let score = 1;
  try {
    const u = new URL(url);
    if (SKIP_HOST_RE.test(u.hostname)) return 0;
    if (EVENT_PATH_RE.test(u.pathname)) score += 3;
    if (EVENT_PATH_RE.test(title) || EVENT_PATH_RE.test(snippet)) score += 1;
    if (u.pathname.length > 20) score += 1;
  } catch {
    return 0;
  }
  return score;
}