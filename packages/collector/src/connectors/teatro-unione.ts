import type { CollectedEvent } from "../types.js";
import {
  cleanTitle,
  decodeHtmlEntities,
  inferCategory,
  parseEventDateHints,
  stripHtml,
} from "../normalize.js";
import { fetchHtml } from "./fetch-html.js";
import { parseRomeLocalDateTime } from "./ics-parse.js";

const BASE = "https://www.teatrounioneviterbo.it";
const VENUE = "Teatro dell'Unione";
const CITY = "Viterbo";

/** Pagine istituzionali, non singoli spettacoli. */
const SKIP_SLUGS = new Set([
  "feed",
  "comments",
  "wp-json",
  "xmlrpc.php",
  "affitto-del-teatro",
  "biglietti-abbonamenti",
  "carnet",
  "contatti",
  "il-teatro",
  "visite-guidate",
  "librerie",
  "matinee-2026-2027",
  "eventi-nel-foyer",
  "la-stagione",
  "musica",
  "danza",
  "teatro-ragazzi",
  "altre-attivita",
  "prossimi",
  "spotlight",
  "capodanno",
  "prosa",
  "uncategorized",
]);

function slugFromUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.replace(/^www\./, "") !== "teatrounioneviterbo.it") return null;
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts.length !== 1) return null;
    return parts[0].toLowerCase();
  } catch {
    return null;
  }
}

export function extractTeatroUnionePostUrls(html: string, baseUrl = BASE): string[] {
  const found = new Set<string>();
  const re = /href="(https?:\/\/(?:www\.)?teatrounioneviterbo\.it\/([a-z0-9][a-z0-9-]*)\/?)"/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const url = m[1].replace(/\/$/, "") + "/";
    const slug = m[2].toLowerCase();
    if (SKIP_SLUGS.has(slug)) continue;
    if (slug.startsWith("wp-")) continue;
    if (slug.includes("page")) continue;
    found.add(url);
  }
  return [...found].sort();
}

export interface ParseTeatroUnioneOptions {
  /** Per test e verifica: orologio fittizio (default: adesso). */
  referenceDate?: Date;
}

function romeCalendarParts(instant: Date): { year: number; monthIndex: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Rome",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const pick = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? "0");
  return { year: pick("year"), monthIndex: pick("month") - 1, day: pick("day") };
}

function applyItalianShowTime(start: Date, plain: string): Date {
  const match = plain.match(/ore\s+(\d{1,2})[:.](\d{2})/i);
  if (!match) return start;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return start;
  const { year, monthIndex, day } = romeCalendarParts(start);
  const rome = parseRomeLocalDateTime(year, monthIndex, day, hours, minutes, 0);
  return rome ?? start;
}

export function parseTeatroUnioneEventPage(
  html: string,
  eventUrl: string,
  options?: ParseTeatroUnioneOptions,
): CollectedEvent | null {
  const titleRaw =
    stripHtml(
      html.match(/<h1[^>]*class="[^"]*entry-title[^"]*"[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ??
        html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ??
        "",
    ) || "";
  const title = cleanTitle(decodeHtmlEntities(titleRaw));
  if (!title) return null;

  const ogDesc = decodeHtmlEntities(
    html.match(/property="og:description"[^>]+content="([^"]+)"/i)?.[1] ??
      html.match(/content="([^"]+)"[^>]+property="og:description"/i)?.[1] ??
      "",
  );

  const entry =
    html.match(/<article[^>]*class="[^"]*post[^"]*"[^>]*>([\s\S]*?)<\/article>/i)?.[1] ??
    html.match(/<div[^>]*class="[^"]*entry-content[^"]*"[^>]*>([\s\S]*?)<\/div>/i)?.[1] ??
    html;

  const plain = `${ogDesc}\n${decodeHtmlEntities(stripHtml(entry).slice(0, 4000))}`;
  let { start, end } = parseEventDateHints(plain);
  if (!start || Number.isNaN(start.getTime())) return null;

  start = applyItalianShowTime(start, plain);
  if (end) end = applyItalianShowTime(end, plain);

  const now = options?.referenceDate ?? new Date();
  const horizonEnd = new Date(now);
  horizonEnd.setDate(horizonEnd.getDate() + 120);
  if (start > horizonEnd) return null;
  if ((end ?? start) < new Date(now.getTime() - 86400000)) return null;

  const image_url =
    html.match(/property="og:image"[^>]+content="([^"]+)"/i)?.[1] ??
    html.match(/content="([^"]+)"[^>]+property="og:image"/i)?.[1] ??
    entry.match(/<img[^>]+src="(https?:\/\/[^"]+wp-content[^"]+)"/i)?.[1];

  return {
    external_id: eventUrl,
    title,
    description: plain.slice(0, 500) || undefined,
    start_date: start.toISOString(),
    end_date: end?.toISOString() ?? null,
    venue: VENUE,
    city: CITY,
    category: inferCategory(`${title} ${plain.slice(0, 200)}`, []),
    event_url: eventUrl,
    image_url: image_url ?? null,
  };
}

async function sleep(ms: number): Promise<void> {
  await new Promise((r) => setTimeout(r, ms));
}

export async function collectTeatroUnioneHtml(pageUrl: string): Promise<CollectedEvent[]> {
  const seedUrls = [pageUrl, `${BASE}/`, `${BASE}/la-stagione/`];
  const postUrls = new Set<string>();

  for (const seed of seedUrls) {
    try {
      const html = await fetchHtml(seed);
      for (const u of extractTeatroUnionePostUrls(html)) postUrls.add(u);
    } catch {
      /* pagina seed opzionale */
    }
  }

  const events: CollectedEvent[] = [];
  const urls = [...postUrls].slice(0, 48);

  for (const url of urls) {
    try {
      const html = await fetchHtml(url);
      const ev = parseTeatroUnioneEventPage(html, url);
      if (ev) events.push(ev);
      await sleep(120);
    } catch {
      continue;
    }
  }

  return dedupeByExternalId(events);
}

function dedupeByExternalId(events: CollectedEvent[]): CollectedEvent[] {
  const seen = new Set<string>();
  const out: CollectedEvent[] = [];
  for (const e of events) {
    if (seen.has(e.external_id)) continue;
    seen.add(e.external_id);
    out.push(e);
  }
  return out;
}