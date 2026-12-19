import { fetchHtml } from "../connectors/fetch-html.js";

export type ProbeKind = "rss" | "ics" | "html" | "unknown";

export interface ProbeResult {
  kind: ProbeKind;
  /** URL effettiva per il connettore (feed o ics), se diversa dal candidato */
  acquisition_url: string | null;
  connector: "rss-generic" | "ics-generic" | null;
  score: number;
  sample_items: number;
  future_items: number;
  details: Record<string, unknown>;
}

const RSS_CONTENT_RE = /<(rss|feed|rdf:RDF)[\s>]/i;
const ICS_MARKERS = /BEGIN:VCALENDAR/i;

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
  if (lower.endsWith(".xml") || lower.includes("/feed") || lower.endsWith(".rss")) {
    return probeFeedUrl(pageUrl, horizonDays, "rss");
  }
  if (lower.endsWith(".ics")) {
    return probeFeedUrl(pageUrl, horizonDays, "ics");
  }

  let html: string;
  try {
    html = await fetchHtml(pageUrl, { retries: 1 });
  } catch (error) {
    base.details.error = (error as Error).message;
    return base;
  }

  const rssUrl = discoverRssLink(html, pageUrl);
  if (rssUrl) {
    const rssProbe = await probeFeedUrl(rssUrl, horizonDays, "rss");
    rssProbe.details.discovered_from = pageUrl;
    return rssProbe;
  }

  const icsUrl = discoverIcsLink(html, pageUrl);
  if (icsUrl) {
    const icsProbe = await probeFeedUrl(icsUrl, horizonDays, "ics");
    icsProbe.details.discovered_from = pageUrl;
    return icsProbe;
  }

  if (ICS_MARKERS.test(html)) {
    return probeFeedUrl(pageUrl, horizonDays, "ics");
  }

  if (countJsonLdEvents(html) >= 1) {
    base.kind = "html";
    base.score = 2;
    base.details.json_ld_events = countJsonLdEvents(html);
    base.details.note = "HTML con JSON-LD Event: connettore dedicato in revisione";
    return base;
  }

  if (EVENT_PAGE_HINT.test(html) && EVENT_PAGE_HINT.test(pageUrl)) {
    base.kind = "html";
    base.score = 1;
    base.details.note = "Pagina eventi HTML: serve connettore specifico o parser generico";
  }

  return base;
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
    return result;
  }

  if (force === "rss" && !RSS_CONTENT_RE.test(body)) {
    result.kind = "unknown";
    result.connector = null;
    result.details.error = "Contenuto non RSS/Atom";
    return result;
  }

  if (force === "ics" && !ICS_MARKERS.test(body)) {
    result.kind = "unknown";
    result.connector = null;
    result.details.error = "Contenuto non iCalendar";
    return result;
  }

  const now = Date.now();
  const horizonMs = horizonDays * 24 * 60 * 60 * 1000;
  const dates =
    force === "rss" ? extractRssItemDates(body) : extractIcsEventDates(body);

  result.sample_items = dates.length;
  result.future_items = dates.filter((t) => t >= now - 24 * 60 * 60 * 1000 && t <= now + horizonMs).length;

  if (result.future_items >= 3) result.score = 5;
  else if (result.future_items >= 1) result.score = 4;
  else if (result.sample_items >= 5) result.score = 2;
  else if (result.sample_items >= 1) result.score = 1;

  return result;
}

const EVENT_PAGE_HINT = /(eventi|calendario|agenda|manifestazioni)/i;

function discoverRssLink(html: string, pageUrl: string): string | null {
  const linkRe =
    /<link[^>]+rel=["']alternate["'][^>]*type=["']application\/(?:rss\+xml|atom\+xml)["'][^>]*href=["']([^"']+)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = linkRe.exec(html))) {
    try {
      return new URL(match[1], pageUrl).toString();
    } catch {
      continue;
    }
  }
  const altRe =
    /<link[^>]+href=["']([^"']+)["'][^>]*rel=["']alternate["'][^>]*type=["']application\/(?:rss\+xml|atom\+xml)["']/gi;
  while ((match = altRe.exec(html))) {
    try {
      return new URL(match[1], pageUrl).toString();
    } catch {
      continue;
    }
  }
  return null;
}

function discoverIcsLink(html: string, pageUrl: string): string | null {
  const re = /href=["']([^"']+\.ics[^"']*)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    try {
      return new URL(match[1], pageUrl).toString();
    } catch {
      continue;
    }
  }
  return null;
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

function extractRssItemDates(xml: string): number[] {
  const dates: number[] = [];
  const pubRe = /<pubDate>([^<]+)<\/pubDate>/gi;
  let m: RegExpExecArray | null;
  while ((m = pubRe.exec(xml))) {
    const t = Date.parse(m[1]);
    if (!Number.isNaN(t)) dates.push(t);
  }
  const updatedRe = /<updated>([^<]+)<\/updated>/gi;
  while ((m = updatedRe.exec(xml))) {
    const t = Date.parse(m[1]);
    if (!Number.isNaN(t)) dates.push(t);
  }
  return dates;
}

function extractIcsEventDates(ics: string): number[] {
  const dates: number[] = [];
  const dtRe = /^DTSTART(?:;[^:]*)?:(.+)$/gim;
  let m: RegExpExecArray | null;
  while ((m = dtRe.exec(ics))) {
    const parsed = parseIcsDate(m[1].trim());
    if (parsed !== null) dates.push(parsed);
  }
  return dates;
}

function parseIcsDate(raw: string): number | null {
  if (/^\d{8}$/.test(raw)) {
    const y = Number(raw.slice(0, 4));
    const mo = Number(raw.slice(4, 6)) - 1;
    const d = Number(raw.slice(6, 8));
    return Date.UTC(y, mo, d);
  }
  if (/^\d{8}T\d{6}Z?$/.test(raw)) {
    const iso = `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}T${raw.slice(9, 11)}:${raw.slice(11, 13)}:${raw.slice(13, 15)}Z`;
    const t = Date.parse(iso);
    return Number.isNaN(t) ? null : t;
  }
  const t = Date.parse(raw);
  return Number.isNaN(t) ? null : t;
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