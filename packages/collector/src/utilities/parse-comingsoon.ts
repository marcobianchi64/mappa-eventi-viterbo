import type { UtilityCinemaFilm, UtilityCinemaShowing } from "@atlas/core";

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function decodeHtml(text: string): string {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

/** Estrae coppie idf / titolo dalla pagina provincia ComingSoon. */
export function listComingSoonProvinceFilms(
  html: string,
): Array<{ idf: string; title: string }> {
  const seen = new Set<string>();
  const films: Array<{ idf: string; title: string }> = [];
  const re = /href="\/cinema\/[^/]+\/\?idf=(\d+)"[^>]*title="([^"]+)"/g;

  for (const match of html.matchAll(re)) {
    const idf = match[1]!;
    let title = decodeHtml(stripTags(match[2] ?? ""));
    if (!title || seen.has(idf)) continue;
    const lower = title.toLowerCase();
    if (
      lower.includes("trova il cinema") ||
      lower.includes("acquista il biglietto") ||
      lower.includes("nei cinema")
    ) {
      continue;
    }
    seen.add(idf);
    films.push({ idf, title });
  }

  return films;
}

function parseShowtimeTokens(raw: string): string[] {
  const normalized = raw.replace(/(\d{1,2})\.(\d{2})/g, "$1:$2");
  const times = [
    ...normalized.matchAll(/(?:^|[^\d])([01]?\d|2[0-3]):([0-5]\d)/g),
  ].map((match) => `${match[1]!.padStart(2, "0")}:${match[2]}`);
  return [...new Set(times)];
}

/** Palinsesto per un singolo film (`/cinema/viterbo/?idf=…`). */
export function parseCinemaFromComingSoonFilmPage(
  html: string,
  fallbackTitle?: string,
): UtilityCinemaFilm | null {
  const ogTitle = html.match(/property="og:title" content="([^"]+)"/)?.[1];
  let title =
    fallbackTitle ??
    ogTitle?.replace(/\s+a\s+Viterbo.*$/i, "").trim() ??
    html.match(/<h1[^>]*>([^<]+)</)?.[1];
  title = decodeHtml(stripTags(title ?? ""));
  if (!title) return null;

  const showings: UtilityCinemaShowing[] = [];
  const showingRe =
    /<div class="cs-box col-xs-12 mbm">[\s\S]*?href="(\/cinema\/[^"]+)"[\s\S]*?titolo">([^<]+)<[\s\S]*?descrizione p-small">([^<]*)<[\s\S]*?Orari e prezzi:<\/b>\s*([^<]+)/g;

  for (const match of html.matchAll(showingRe)) {
    const cinema = decodeHtml(stripTags(match[2] ?? ""));
    const townLine = decodeHtml(stripTags(match[3] ?? ""));
    const town = townLine.replace(/\(VT\)/i, "").trim().split(/\s+/).pop();
    const times = parseShowtimeTokens(match[4] ?? "");
    const venueUrl = match[1];
    if (!cinema || times.length === 0) continue;

    showings.push({
      cinema,
      town: town || undefined,
      times,
      url: venueUrl ? `https://www.comingsoon.it${venueUrl}` : undefined,
    });
  }

  if (showings.length === 0) return null;

  const filmUrlMatch = html.match(/href="(\/film\/[^"]+\/scheda\/)"[^>]*title="/);
  return {
    title,
    url: filmUrlMatch ? `https://www.comingsoon.it${filmUrlMatch[1]}` : undefined,
    showings,
  };
}