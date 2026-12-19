import { inferComuneFromText } from "@atlas/core";
import type { CollectedEvent } from "../types.js";
import { cleanTitle, inferCategory, stripHtml } from "../normalize.js";
import {
  normalizeInclusiveEndDate,
  parseIcsDateValue,
  readIcsField,
  unfoldIcs,
} from "./ics-parse.js";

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
  const unfolded = unfoldIcs(ics);
  const blocks = unfolded.split(/BEGIN:VEVENT/i).slice(1);
  const out: CollectedEvent[] = [];

  for (const block of blocks) {
    const chunk = block.split(/END:VEVENT/i)[0] ?? block;
    const summaryF = readIcsField(chunk, "SUMMARY");
    const descriptionF = readIcsField(chunk, "DESCRIPTION");
    const locationF = readIcsField(chunk, "LOCATION");
    const uidF = readIcsField(chunk, "UID");
    const dtStartF = readIcsField(chunk, "DTSTART");
    if (!summaryF || !dtStartF) continue;

    const start = parseIcsDateValue(dtStartF.value, dtStartF.params);
    if (!start) continue;
    const dtEndF = readIcsField(chunk, "DTEND");
    const endRaw = dtEndF?.value ?? "";
    const endParsed = dtEndF ? parseIcsDateValue(dtEndF.value, dtEndF.params) : null;
    const end = normalizeInclusiveEndDate(start, endParsed, endRaw);

    const summary = summaryF.value.replace(/\\n/g, " ").replace(/\\,/g, ",");
    const title = cleanTitle(stripHtml(summary));
    const locText = locationF?.value.replace(/\\n/g, " ").replace(/\\,/g, ",") ?? "";
    const description = descriptionF?.value.replace(/\\n/g, " ").replace(/\\,/g, ",") ?? "";
    const comuneKey = inferComuneFromText(`${title} ${locText} ${description}`);
    const category = inferCategory(title, [locText, description]);

    const external_id = uidF?.value.trim() || `${fallbackUrl}#${title}-${start.toISOString()}`;

    out.push({
      external_id,
      title,
      description: description.slice(0, 500) || undefined,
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

function dedupeByExternalId(events: CollectedEvent[]): CollectedEvent[] {
  const map = new Map<string, CollectedEvent>();
  for (const e of events) map.set(e.external_id, e);
  return [...map.values()];
}