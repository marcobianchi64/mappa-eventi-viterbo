import {
  extractEventDescriptionFromHtml,
  isIntermediaryEventUrl,
  isIntermediaryImageUrl,
  isHttpUrl,
  pickOfficialOutboundUrl,
} from "@atlas/core";
import type { CollectedEvent } from "./types.js";
import { fetchHtml } from "./connectors/fetch-html.js";
import { resolveEventImageFromUrlThrottled } from "./resolve-event-image.js";

const PROVENANCE_LABEL = "Segnalazione editoriale";

function provenanceNote(articleUrl: string): string {
  return `${PROVENANCE_LABEL}: ${articleUrl}`;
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
    return item;
  }

  const officialUrl = pickOfficialOutboundUrl(articleHtml, articleUrl);
  if (!officialUrl) return item;

  let description = item.description ?? null;
  let imageUrl: string | null | undefined = item.image_url ?? null;
  if (isIntermediaryImageUrl(imageUrl)) imageUrl = null;

  try {
    const officialHtml = await fetchHtml(officialUrl);
    const fromOrigin = extractEventDescriptionFromHtml(officialHtml);
    if (fromOrigin) {
      description = [fromOrigin, provenanceNote(articleUrl)].join("\n\n");
    } else if (!description) {
      description = provenanceNote(articleUrl);
    } else if (!description.includes(PROVENANCE_LABEL)) {
      description = `${description}\n\n${provenanceNote(articleUrl)}`;
    }
  } catch {
    if (!description) description = provenanceNote(articleUrl);
  }

  if (!isHttpUrl(imageUrl)) {
    imageUrl = await resolveEventImageFromUrlThrottled(officialUrl, throttleMs);
  }

  return {
    ...item,
    event_url: officialUrl,
    description: description ?? undefined,
    image_url: imageUrl ?? undefined,
  };
}