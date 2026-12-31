import { isHttpUrl } from "./safe-url.js";
import { resolvePageAssetUrl } from "./event-page-image.js";
import { formatEventSchedule } from "./event-schedule.js";
import { getEventDisplayTitle } from "./title-format.js";
import type { AtlasEvent } from "./types/event.js";

/** Domini editoriali / aggregatori: non citare né ripubblicare contenuti; cercare origine organizzatore. */
const INTERMEDIARY_HOST_RE =
  /(^|\.)viterbotoday\.it$|(^|\.)tusciaup\.it$|(^|\.)tusciaeventi\.it$|(^|\.)tusciaweb\.it$|(^|\.)eventidellatuscia\.it$|(^|\.)today\.it$/i;

const EDITORIAL_PROSE_MARKER_RE =
  /l['\u2019]?articolo\s*\||promosso dall|amministrazione comunale|prosegue con|fine settimana,?\s+l['\u2019]?ultimo|\[\s*\.\.\.\s*\]/i;

export type EventPublicationFields = Pick<
  AtlasEvent,
  "title" | "start_date" | "end_date" | "venue" | "city" | "event_url" | "image_url" | "description"
>;

function decodeBasicHtmlEntities(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, code) => {
      const n = Number(code);
      return Number.isFinite(n) ? String.fromCodePoint(n) : _;
    })
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'");
}

const INTERMEDIARY_PROVENANCE_LINE_RE = /^(Segnalazione editoriale|Fonte:)/i;

const SKIP_OUTBOUND_HOST_RE =
  /(facebook\.com|instagram\.com|tiktok\.com|youtube\.com|twitter\.com|x\.com|citynews\.|today\.it\/notizie|itunes\.apple\.com|play\.google\.com|iabeurope\.)/i;

const OFFICIAL_HOST_HINT_RE =
  /(comune\.|\.comune\.|proloco|teatro|teatrounione|museo|parrocchia|aps\.|associazion|festival|regione\.)/i;

const OFFICIAL_PATH_HINT_RE = /(eventi|programma|calendario|manifestazioni|spettacol|mostra|sagra)/i;

export function isIntermediaryEventUrl(url: string | null | undefined): boolean {
  if (!url || !isHttpUrl(url.trim())) return false;
  try {
    return INTERMEDIARY_HOST_RE.test(new URL(url.trim()).hostname);
  } catch {
    return false;
  }
}

export function isIntermediaryImageUrl(url: string | null | undefined): boolean {
  if (!url || !isHttpUrl(url.trim())) return false;
  try {
    const host = new URL(url.trim()).hostname.toLowerCase();
    if (INTERMEDIARY_HOST_RE.test(host)) return true;
    return (
      host.includes("citynews") ||
      host.includes("viterbotoday") ||
      host.includes("tusciaeventi") ||
      host.includes("eventidellatuscia")
    );
  } catch {
    return false;
  }
}

function metaDescription(html: string): string | null {
  const patterns = [
    /<meta[^>]+(?:property|name)=["']og:description["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']og:description["']/i,
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i,
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m?.[1]?.trim()) return m[1].trim();
  }
  return null;
}

/** Testo breve dalla pagina ufficiale (Open Graph / meta description), non dall’articolo editoriale. */
export function extractEventDescriptionFromHtml(html: string, maxLen = 480): string | null {
  const raw = metaDescription(html);
  if (!raw) return null;
  const plain = raw.replace(/\s+/g, " ").trim();
  if (plain.length <= maxLen) return plain;
  return `${plain.slice(0, maxLen - 1).trim()}…`;
}

export function extractArticleOutboundUrls(html: string, articleUrl: string): string[] {
  const out: string[] = [];
  const re = /href=["']([^"']+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const resolved = resolvePageAssetUrl(m[1], articleUrl);
    if (resolved && isHttpUrl(resolved)) out.push(resolved);
  }
  return out;
}

function scoreOfficialOutboundUrl(candidate: string, articleUrl: string): number {
  let score = 0;
  let articleHost = "";
  let candidateHost = "";
  try {
    articleHost = new URL(articleUrl).hostname.toLowerCase();
    candidateHost = new URL(candidate).hostname.toLowerCase();
  } catch {
    return 0;
  }

  if (candidateHost === articleHost) return 0;
  if (INTERMEDIARY_HOST_RE.test(candidateHost)) return 0;
  if (SKIP_OUTBOUND_HOST_RE.test(candidate)) return 0;

  try {
    const path = new URL(candidate).pathname.toLowerCase();
    if (OFFICIAL_PATH_HINT_RE.test(path)) score += 2;
    if (path.length > 12) score += 1;
  } catch {
    return 0;
  }

  if (OFFICIAL_HOST_HINT_RE.test(candidateHost)) score += 4;
  if (candidateHost.endsWith(".it")) score += 1;

  return score;
}

/** Miglior link esterno verso organizzatore / calendario ufficiale nell’articolo intermediario. */
export function pickOfficialOutboundUrl(html: string, articleUrl: string): string | null {
  const candidates = extractArticleOutboundUrls(html, articleUrl);
  let best: { url: string; score: number } | null = null;

  for (const url of candidates) {
    const score = scoreOfficialOutboundUrl(url, articleUrl);
    if (score < 3) continue;
    if (!best || score > best.score) best = { url, score };
  }

  return best?.url ?? null;
}

/** Testo copiato da articoli di aggregatori/editori (da non mostrare né salvare). */
export function isEditorialProseDescription(description: string | null | undefined): boolean {
  if (!description?.trim()) return false;
  const plain = decodeBasicHtmlEntities(description.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")).trim();
  if (EDITORIAL_PROSE_MARKER_RE.test(plain)) return true;
  if (plain.length < 120) return false;
  const sentenceHints = (plain.match(/[.!?]/g) ?? []).length;
  return plain.length >= 220 && sentenceHints >= 2;
}

/**
 * Scheda essenziale Atlas (titolo, luogo, date) senza riprendere formulazioni di terzi.
 */
export function buildMinimalEventDescription(event: Pick<AtlasEvent, "title" | "start_date" | "end_date" | "venue" | "city">): string {
  const title = getEventDisplayTitle(event as AtlasEvent);
  const place =
    [event.venue, event.city]
      .map((v) => v?.trim())
      .filter(Boolean)
      .join(", ") || "provincia di Viterbo";
  const when = formatEventSchedule(event);
  const chunks: string[] = [`Appuntamento a ${place}.`];
  if (title) chunks.push(title.endsWith(".") ? title : `${title}.`);
  if (when) chunks.push(`Date: ${when}.`);
  return chunks.join(" ").replace(/\s+/g, " ").trim();
}

/** Rimuove citazioni interne a testate/aggregatori (non per utenti finali). */
export function stripIntermediaryProvenanceText(description: string | null | undefined): string | null {
  if (!description?.trim()) return null;
  const lines = description
    .split(/\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !INTERMEDIARY_PROVENANCE_LINE_RE.test(line));
  const joined = lines.join("\n").trim();
  return joined || null;
}

/** Link pagina evento mostrabile in app pubblica (no intermediari). */
export function getPublicEventPageUrl(eventUrl: string | null | undefined): string | null {
  const trimmed = eventUrl?.trim();
  if (!trimmed || !isHttpUrl(trimmed) || isIntermediaryEventUrl(trimmed)) return null;
  return trimmed;
}

/** Locandina mostrabile in app pubblica. */
export function getPublicEventImageUrl(
  imageUrl: string | null | undefined,
  eventUrl?: string | null,
): string | null {
  const raw = imageUrl?.trim();
  if (!raw || !isHttpUrl(raw) || isIntermediaryImageUrl(raw)) return null;
  if (isIntermediaryEventUrl(eventUrl)) return null;
  return raw.startsWith("//") ? `https:${raw}` : raw;
}

/** Vista pubblica: dati essenziali senza citazione/foto intermediari. */
export function sanitizeEventForPublicDisplay<T extends EventPublicationFields>(event: T): T {
  const stored = applyPublicationStorageFields(event);
  const publicEventUrl = getPublicEventPageUrl(stored.event_url);
  const publicImageUrl = getPublicEventImageUrl(stored.image_url, stored.event_url);
  const description =
    stored.description?.trim() ||
    buildMinimalEventDescription(event);
  return {
    ...event,
    event_url: publicEventUrl,
    image_url: publicImageUrl,
    description,
  };
}

/** Scrittura DB dopo collect: niente testo/foto/link intermediario in pubblicazione. */
export function applyPublicationStorageFields<T extends EventPublicationFields>(event: T): T {
  let description = stripIntermediaryProvenanceText(event.description);
  let imageUrl = event.image_url;
  let eventUrl = event.event_url;

  if (isIntermediaryImageUrl(imageUrl)) {
    imageUrl = null;
  }
  if (isIntermediaryEventUrl(eventUrl)) {
    eventUrl = null;
    imageUrl = null;
    description = buildMinimalEventDescription(event);
  } else if (isEditorialProseDescription(description)) {
    description = buildMinimalEventDescription(event);
  }

  return {
    ...event,
    event_url: eventUrl,
    image_url: imageUrl,
    description,
  };
}