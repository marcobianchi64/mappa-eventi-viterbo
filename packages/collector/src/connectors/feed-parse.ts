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

/** Date evento dedotte dai titoli (non dalla data di pubblicazione). */
export function countFutureEventsFromFeedTitles(
  items: FeedItemSnippet[],
  horizonDays: number,
): { sample: number; future: number } {
  const now = Date.now();
  const horizonMs = horizonDays * 24 * 60 * 60 * 1000;
  let future = 0;
  for (const item of items) {
    const { start } = parseItalianDateRange(item.title);
    if (!start) continue;
    const t = start.getTime();
    if (t >= now - 24 * 60 * 60 * 1000 && t <= now + horizonMs) future += 1;
  }
  return { sample: items.length, future };
}