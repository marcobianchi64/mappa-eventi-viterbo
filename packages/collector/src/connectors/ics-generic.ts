import { inferComuneFromText } from "@atlas/core";
import type { CollectedEvent } from "../types.js";
import { cleanTitle, inferCategory, stripHtml } from "../normalize.js";

/** Parser minimale iCalendar per feed pubblici (Pro Loco, comuni). */
export async function collectIcsGeneric(feedUrl: string): Promise<CollectedEvent[]> {
  const res = await fetch(feedUrl, {
    headers: {
      "User-Agent": "AtlasCollector/1.0",
      Accept: "text/calendar,text/plain,*/*",
    },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`ICS ${res.status}: ${feedUrl}`);
  const text = await res.text();
  return parseIcsEvents(text, feedUrl);
}

export function parseIcsEvents(ics: string, fallbackUrl: string): CollectedEvent[] {
  const blocks = ics.split(/BEGIN:VEVENT/i).slice(1);
  const out: CollectedEvent[] = [];

  for (const block of blocks) {
    const chunk = block.split(/END:VEVENT/i)[0] ?? block;
    const summary = readField(chunk, "SUMMARY");
    const description = readField(chunk, "DESCRIPTION");
    const location = readField(chunk, "LOCATION");
    const uid = readField(chunk, "UID");
    const dtStart = readField(chunk, "DTSTART");
    if (!summary || !dtStart) continue;

    const start = parseIcsDateValue(dtStart);
    if (!start) continue;
    const dtEnd = readField(chunk, "DTEND");
    const end = dtEnd ? parseIcsDateValue(dtEnd) : null;

    const title = cleanTitle(stripHtml(summary.replace(/\\n/g, " ").replace(/\\,/g, ",")));
    const locText = location?.replace(/\\n/g, " ").replace(/\\,/g, ",") ?? "";
    const comuneKey = inferComuneFromText(`${title} ${locText} ${description ?? ""}`);
    const category = inferCategory(title, [locText, description ?? ""]);

    const external_id = uid?.trim() || `${fallbackUrl}#${title}-${start.toISOString()}`;

    out.push({
      external_id,
      title,
      description: description?.slice(0, 500) ?? undefined,
      start_date: start.toISOString(),
      end_date: end?.toISOString() ?? null,
      venue: locText || null,
      city: comuneKey ?? null,
      category,
      event_url: fallbackUrl,
    });
  }

  return dedupeByExternalId(out);
}

function readField(block: string, name: string): string | null {
  const re = new RegExp(`^${name}(?:;[^:]*)?:(.+)$`, "im");
  const match = block.match(re);
  return match ? match[1].trim() : null;
}

function parseIcsDateValue(raw: string): Date | null {
  const v = raw.trim();
  if (/^\d{8}$/.test(v)) {
    const y = Number(v.slice(0, 4));
    const m = Number(v.slice(4, 6)) - 1;
    const d = Number(v.slice(6, 8));
    return new Date(Date.UTC(y, m, d, 12, 0, 0));
  }
  if (/^\d{8}T\d{6}Z?$/.test(v)) {
    const iso = `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}T${v.slice(9, 11)}:${v.slice(11, 13)}:${v.slice(13, 15)}Z`;
    const t = new Date(iso);
    return Number.isNaN(t.getTime()) ? null : t;
  }
  const t = new Date(v);
  return Number.isNaN(t.getTime()) ? null : t;
}

function dedupeByExternalId(events: CollectedEvent[]): CollectedEvent[] {
  const map = new Map<string, CollectedEvent>();
  for (const e of events) map.set(e.external_id, e);
  return [...map.values()];
}