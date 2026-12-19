import { XMLParser } from "fast-xml-parser";
import { decodeHtmlEntities, parseItalianDateRange, stripHtml } from "../normalize.js";

export interface FeedItemSnippet {
  title: string;
}

export type FeedFormat = "rss2" | "atom" | "unknown";

export function parseFeedFormat(xml: string): FeedFormat {
  if (/<rss[\s>]/i.test(xml) && /<channel/i.test(xml)) return "rss2";
  if (/<feed[\s>]/i.test(xml)) return "atom";
  return "unknown";
}

export function parseFeedItemSnippets(xml: string, maxItems = 40): FeedItemSnippet[] {
  const parser = new XMLParser({ ignoreAttributes: false });
  const doc = parser.parse(xml);
  const out: FeedItemSnippet[] = [];

  const rssItems = doc?.rss?.channel?.item;
  if (rssItems) {
    const list = Array.isArray(rssItems) ? rssItems : [rssItems];
    for (const item of list.slice(0, maxItems)) {
      const title = stripHtml(decodeHtmlEntities(String(item?.title ?? ""))).trim();
      if (title) out.push({ title });
    }
    return out;
  }

  const entries = doc?.feed?.entry;
  if (entries) {
    const list = Array.isArray(entries) ? entries : [entries];
    for (const entry of list.slice(0, maxItems)) {
      const title = stripHtml(decodeHtmlEntities(String(entry?.title?.["#text"] ?? entry?.title ?? ""))).trim();
      if (title) out.push({ title });
    }
  }

  return out;
}

const MONTH_NAMES =
  /gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre/i;

/** Date evento dedotte dai titoli (non dalla data di pubblicazione). */
export function countFutureEventsFromFeedTitles(
  items: FeedItemSnippet[],
  horizonDays: number,
): { sample: number; future: number } {
  const now = Date.now();
  const horizonMs = horizonDays * 24 * 60 * 60 * 1000;
  let future = 0;
  for (const item of items) {
    const start = inferEventStartFromTitle(item.title);
    if (!start) continue;
    const t = start.getTime();
    if (t >= now - 24 * 60 * 60 * 1000 && t <= now + horizonMs) future += 1;
  }
  return { sample: items.length, future };
}

function calendarDate(y: number, monthIndex: number, day: number, hour = 12): Date | null {
  if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return null;
  const d = new Date(y, monthIndex, day, hour, 0, 0);
  if (d.getFullYear() !== y || d.getMonth() !== monthIndex || d.getDate() !== day) return null;
  return d;
}

export function inferEventStartFromTitle(title: string): Date | null {
  const fromRange = parseItalianDateRange(title);
  if (fromRange.start) return fromRange.start;

  const monthWord = MONTH_NAMES.source;
  const commaDays = title.match(
    new RegExp(`(?<![0-9])(\\d{1,2}(?:,\\s*\\d{1,2})+)\\s+(${monthWord})\\s+(\\d{4})`, "i"),
  );
  if (commaDays) {
    const firstDay = Number(commaDays[1].split(",")[0].trim());
    const months: Record<string, number> = {
      gennaio: 0,
      febbraio: 1,
      marzo: 2,
      aprile: 3,
      maggio: 4,
      giugno: 5,
      luglio: 6,
      agosto: 7,
      settembre: 8,
      ottobre: 9,
      novembre: 10,
      dicembre: 11,
    };
    const m = months[commaDays[2].toLowerCase()];
    if (m !== undefined) return calendarDate(Number(commaDays[3]), m, firstDay);
  }

  const words = title.match(new RegExp(`(\\d{1,2})\\s+(${monthWord})\\s+(\\d{4})`, "i"));
  if (words) {
    const months: Record<string, number> = {
      gennaio: 0,
      febbraio: 1,
      marzo: 2,
      aprile: 3,
      maggio: 4,
      giugno: 5,
      luglio: 6,
      agosto: 7,
      settembre: 8,
      ottobre: 9,
      novembre: 10,
      dicembre: 11,
    };
    const m = months[words[2].toLowerCase()];
    if (m !== undefined) {
      return calendarDate(Number(words[3]), m, Number(words[1]));
    }
  }

  const slash = title.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})\b/);
  if (slash) {
    const day = Number(slash[1]);
    const month = Number(slash[2]);
    const y = Number(slash[3]);
    return calendarDate(y, month - 1, day);
  }

  return null;
}