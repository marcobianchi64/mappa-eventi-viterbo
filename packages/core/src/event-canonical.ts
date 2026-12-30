import { isHttpUrl } from "./safe-url.js";
import { resolvePageAssetUrl } from "./event-page-image.js";

/** Domini editoriali / aggregatori: `event_url` va risolto verso la pagina dell’organizzatore quando possibile. */
const INTERMEDIARY_HOST_RE =
  /(^|\.)viterbotoday\.it$|(^|\.)tusciaup\.it$|(^|\.)today\.it$/i;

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
    return host.includes("citynews") || host.includes("viterbotoday");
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