import type { CollectResult, SourceConnectorConfig } from "./types.js";
import { collectTusciaEventiRss, collectEventiTusciaRss } from "./connectors/rss.js";
import { collectComuneViterboHtml } from "./connectors/comune-viterbo.js";
import { collectViterboTodayHtml } from "./connectors/viterbotoday.js";
import { collectTusciaUpHtml } from "./connectors/tusciaup.js";
import { collectTusciawebEventiRss } from "./connectors/tusciaweb-rss.js";
import { collectIcsGeneric } from "./connectors/ics-generic.js";
import { collectTeatroUnioneHtml } from "./connectors/teatro-unione.js";

export async function collectFromSource(source: SourceConnectorConfig): Promise<CollectResult> {
  const errors: string[] = [];
  let events: import("./types.js").CollectedEvent[] = [];

  try {
    if (source.connector === "rss-tuscia-eventi" && source.feed_url) {
      events = await collectTusciaEventiRss(source.feed_url);
    } else if (source.connector === "rss-eventi-tuscia" && source.feed_url) {
      events = await collectEventiTusciaRss(source.feed_url);
    } else if (source.connector === "html-comune-viterbo" && source.page_url) {
      events = await collectComuneViterboHtml(source.page_url);
    } else if (source.connector === "html-viterbotoday" && source.page_url) {
      events = await collectViterboTodayHtml(source.page_url);
    } else if (source.connector === "html-tusciaup" && source.page_url) {
      events = await collectTusciaUpHtml(source.page_url);
    } else if (source.connector === "rss-tusciaweb-eventi" && source.feed_url) {
      events = await collectTusciawebEventiRss(source.feed_url);
    } else if (source.connector === "rss-generic" && source.feed_url) {
      events = await collectEventiTusciaRss(source.feed_url);
    } else if (source.connector === "ics-generic" && source.feed_url) {
      events = await collectIcsGeneric(source.feed_url);
    } else if (source.connector === "html-teatro-unione" && source.page_url) {
      events = await collectTeatroUnioneHtml(source.page_url);
    } else {
      errors.push(`Connettore non configurato per ${source.id}`);
    }
  } catch (error) {
    errors.push((error as Error).message);
  }

  return { source_id: source.id, events, errors };
}
