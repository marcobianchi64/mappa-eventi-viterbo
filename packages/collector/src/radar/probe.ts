import { fetchHtml } from "../connectors/fetch-html.js";
import {
  countFutureEventsFromFeedTitles,
  parseFeedFormat,
  parseFeedItemSnippets,
} from "../connectors/feed-parse.js";
import { parseIcsDateValue, readIcsField, unfoldIcs } from "../connectors/ics-parse.js";

export type ProbeKind = "rss" | "ics" | "html" | "unknown";

export interface ProbeResult {
  kind: ProbeKind;
  acquisition_url: string | null;
  connector: "rss-generic" | "ics-generic" | null;
  score: number;
  sample_items: number;
  future_items: number;
  details: Record<string, unknown>;
}

const ICS_MARKERS = /BEGIN:VCALENDAR/i;
const EVENT_PATH_HINT = /(eventi|calendario|agenda|manifestazioni|sagre)/i;

export async function probeCandidateUrl(
  pageUrl: string,
  horizonDays = 60,
): Promise<ProbeResult> {
  const base: ProbeResult = {
    kind: "unknown",
    acquisition_url: null,
    connector: null,
    score: 0,
    sample_items: 0,
    future_items: 0,
    details: { page_url: pageUrl },
  };

  const lower = pageUrl.toLowerCase();
  if (lower.endsWith(".ics")) {
    return probeFeedUrl(pageUrl, horizonDays, "ics");
  }
  if (lower.endsWith(".xml") || lower.includes("/feed") || lower.endsWith(".rss")) {
    return probeFeedUrl(pageUrl, horizonDays, "rss");
  }

  let html: string;
  try {
    html = await fetchHtml(pageUrl, { retries: 1 });
  } catch (error) {
    base.details.error = (error as Error).message;
    return base;
  }

  const candidates: ProbeResult[] = [];

  for (const rssUrl of discoverRssLinks(html, pageUrl)) {
    const rssProbe = await probeFeedUrl(rssUrl, horizonDays, "rss");
    rssProbe.details.discovered_from = pageUrl;
    candidates.push(rssProbe);
  }

  for (const icsUrl of discoverIcsLinks(html, pageUrl)) {
    const icsProbe = await probeFeedUrl(icsUrl, horizonDays, "ics");
    icsProbe.details.discovered_from = pageUrl;
    candidates.push(icsProbe);
  }

  if (ICS_MARKERS.test(html)) {
    candidates.push(await probeFeedUrl(pageUrl, horizonDays, "ics"));
  }

  const best = pickBestProbe(candidates);
  if (best && best.score > 0) return best;

  if (countJsonLdEvents(html) >= 1) {
    base.kind = "html";
    base.score = 2;
    base.details.json_ld_events = countJsonLdEvents(html);
    base.details.note = "HTML con JSON-LD Event: connettore dedicato in revisione";
    return base;
  }

  if (EVENT_PATH_HINT.test(html) && EVENT_PATH_HINT.test(pageUrl)) {
    base.kind = "html";
    base.score = 1;
    base.details.note = "Pagina eventi HTML: serve connettore specifico";
  }

  return base;
}

function pickBestProbe(candidates: ProbeResult[]): ProbeResult | null {
  if (!candidates.length) return null;
  return [...candidates].sort((a, b) => b.score - a.score || b.future_items - a.future_items)[0];
}

async function probeFeedUrl(
  feedUrl: string,
  horizonDays: number,
  force: "rss" | "ics",
): Promise<ProbeResult> {
  const result: ProbeResult = {
    kind: force,
    acquisition_url: feedUrl,
    connector: force === "rss" ? "rss-generic" : "ics-generic",
    score: 0,
    sample_items: 0,
    future_items: 0,
    details: { feed_url: feedUrl },
  };

  let body: string;
  try {
    body = await fetchText(feedUrl);
  } catch (error) {
    result.details.error = (error as Error).message;
    result.kind = "unknown";
    result.connector = null;
    return result;
  }

  if (force === "rss") {
    const format = parseFeedFormat(body);
    result.details.feed_format = format;
    if (format !== "rss2") {
      result.kind = "unknown";
      result.connector = null;
      result.details.error =
        format === "atom"
          ? "Feed Atom: raccolta non ancora supportata per auto-attivazione"
          : "Formato feed non RSS 2.0";
      return result;
    }
    const items = parseFeedItemSnippets(body);
    const counts = countFutureEventsFromFeedTitles(items, horizonDays);
    result.sample_items = counts.sample;
    result.future_items = counts.future;
    result.details.scoring = "date nei titoli (non pubDate)";
    scoreProbeCounts(result);
    return result;
  }

  if (!ICS_MARKERS.test(body)) {
    result.kind = "unknown";
    result.connector = null;
    result.details.error = "Contenuto non iCalendar";
    return result;
  }

  const dates = extractIcsEventDates(unfoldIcs(body));
  const now = Date.now();
  const horizonMs = horizonDays * 24 * 60 * 60 * 1000;
  result.sample_items = dates.length;
  result.future_items = dates.filter((t) => t >= now - 24 * 60 * 60 * 1000 && t <= now + horizonMs).length;
  scoreProbeCounts(result);
  return result;
}

function scoreProbeCounts(result: ProbeResult): void {
  if (result.future_items >= 3) result.score = 5;
  else if (result.future_items >= 1) result.score = 4;
  else if (result.sample_items >= 5) result.score = 2;
  else if (result.sample_items >= 1) result.score = 1;
}

function discoverRssLinks(html: string, pageUrl: string): string[] {
  const urls: string[] = [];
  const linkRe =
    /<link[^>]+rel=["']alternate["'][^>]*type=["']application\/(?:rss\+xml|atom\+xml)["'][^>]*href=["']([^"']+)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = linkRe.exec(html))) {
    try {
      urls.push(new URL(match[1], pageUrl).toString());
    } catch {
      continue;
    }
  }
  const altRe =
    /<link[^>]+href=["']([^"']+)["'][^>]*rel=["']alternate["'][^>]*type=["']application\/(?:rss\+xml|atom\+xml)["']/gi;
  while ((match = altRe.exec(html))) {
    try {
      urls.push(new URL(match[1], pageUrl).toString());
    } catch {
      continue;
    }
  }
  return dedupeUrls(urls);
}

function discoverIcsLinks(html: string, pageUrl: string): string[] {
  const urls: string[] = [];
  const re = /href=["']([^"']+\.ics[^"']*)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    try {
      urls.push(new URL(match[1], pageUrl).toString());
    } catch {
      continue;
    }
  }
  return dedupeUrls(urls);
}

function dedupeUrls(urls: string[]): string[] {
  return [...new Set(urls)];
}

function countJsonLdEvents(html: string): number {
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let count = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    try {
      const json = JSON.parse(match[1]) as unknown;
      count += countEventsInJsonLd(json);
    } catch {
      // ignore
    }
  }
  return count;
}

function countEventsInJsonLd(node: unknown): number {
  if (!node || typeof node !== "object") return 0;
  if (Array.isArray(node)) return node.reduce((n, item) => n + countEventsInJsonLd(item), 0);
  const obj = node as Record<string, unknown>;
  const type = obj["@type"];
  let n = 0;
  if (type === "Event" || (Array.isArray(type) && type.includes("Event"))) n += 1;
  if (obj["@graph"]) n += countEventsInJsonLd(obj["@graph"]);
  return n;
}

function extractIcsEventDates(ics: string): number[] {
  const dates: number[] = [];
  const blocks = ics.split(/BEGIN:VEVENT/i).slice(1);
  for (const block of blocks) {
    const chunk = block.split(/END:VEVENT/i)[0] ?? block;
    const dt = readIcsField(chunk, "DTSTART");
    if (!dt) continue;
    const parsed = parseIcsDateValue(dt.value, dt.params);
    if (parsed) dates.push(parsed.getTime());
  }
  return dates;
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "AtlasCollector/1.0 (+https://github.com/marcobianchi64/mappa-eventi-viterbo)",
      Accept: "application/rss+xml, application/xml, text/xml, text/calendar, */*",
    },
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} per ${url}`);
  return res.text();
}