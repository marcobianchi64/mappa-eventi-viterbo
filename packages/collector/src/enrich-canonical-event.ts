import {
  applyPublicationStorageFields,
  buildMinimalEventDescription,
  extractEventDescriptionFromHtml,
  isIntermediaryEventUrl,
  isIntermediaryImageUrl,
  isHttpUrl,
  pickOfficialOutboundUrl,
} from "@atlas/core";
import type { CollectedEvent } from "./types.js";
import { fetchHtml } from "./connectors/fetch-html.js";
import { resolveEventImageFromUrlThrottled } from "./resolve-event-image.js";

/** Nessuna origine trovata: metadati da listing; niente citazione/foto/descrizione intermediario. */
function toMinimalEditorialEvent(item: CollectedEvent, articleUrl: string): CollectedEvent {
  return {
    ...item,
    event_url: articleUrl,
    description: buildMinimalEventDescription(item),
    image_url: undefined,
  };
}

/**
 * Se l'evento arriva da un intermediario (es. ViterboToday), tenta `event_url` ufficiale,
 * descrizione e immagine dalla pagina organizzatore — non dall'editoriale.
 */
export async function enrichCollectedEventCanonical(
  item: CollectedEvent,
  options?: { throttleMs?: number },
): Promise<CollectedEvent> {
  const articleUrl = item.event_url?.trim();
  if (!articleUrl || !isIntermediaryEventUrl(articleUrl)) return item;

  const throttleMs = options?.throttleMs ?? 300;
  let articleHtml: string;
  try {
    articleHtml = await fetchHtml(articleUrl);
  } catch {
    return applyPublicationStorageFields(toMinimalEditorialEvent(item, articleUrl)) as CollectedEvent;
  }

  const officialUrl = pickOfficialOutboundUrl(articleHtml, articleUrl);
  if (!officialUrl) {
    return applyPublicationStorageFields(toMinimalEditorialEvent(item, articleUrl)) as CollectedEvent;
  }

  let description = item.description ?? null;
  let imageUrl: string | null | undefined = item.image_url ?? null;
  if (isIntermediaryImageUrl(imageUrl)) imageUrl = null;

  try {
    const officialHtml = await fetchHtml(officialUrl);
    const fromOrigin = extractEventDescriptionFromHtml(officialHtml);
    if (fromOrigin) description = fromOrigin;
  } catch {
    /* testo opzionale dalla pagina ufficiale */
  }

  if (!isHttpUrl(imageUrl)) {
    imageUrl = await resolveEventImageFromUrlThrottled(officialUrl, throttleMs);
  }

  const enriched = {
    ...item,
    event_url: officialUrl,
    description: description ?? undefined,
    image_url: imageUrl ?? undefined,
  };
  return applyPublicationStorageFields(enriched) as CollectedEvent;
}