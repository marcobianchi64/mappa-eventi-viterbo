import { mergeCinemaFilms, type UtilityCinemaFilm } from "@atlas/core";
import { fetchHtml } from "../connectors/fetch-html.js";
import { parseCinemaFromMyMovies } from "./parse.js";
import {
  listComingSoonProvinceFilms,
  parseCinemaFromComingSoonFilmPage,
} from "./parse-comingsoon.js";

const COMINGSOON_FILM_DELAY_MS = 400;
const MAX_COMINGSOON_FILMS = 35;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface FetchCinemaListingsOptions {
  mymoviesUrl: string;
  comingSoonProvinceUrl?: string;
}

export interface FetchCinemaListingsResult {
  films: UtilityCinemaFilm[];
  sourceLabels: string[];
}

export async function fetchMergedCinemaListings(
  options: FetchCinemaListingsOptions,
): Promise<FetchCinemaListingsResult> {
  const sources: UtilityCinemaFilm[][] = [];
  const sourceLabels: string[] = [];

  const mymoviesHtml = await fetchHtml(options.mymoviesUrl, { retries: 2 });
  const mymoviesFilms = parseCinemaFromMyMovies(mymoviesHtml);
  if (mymoviesFilms.length > 0) {
    sources.push(mymoviesFilms);
    sourceLabels.push("MYmovies");
  }

  if (options.comingSoonProvinceUrl) {
    try {
      const provinceHtml = await fetchHtml(options.comingSoonProvinceUrl, { retries: 1 });
      const filmRefs = listComingSoonProvinceFilms(provinceHtml).slice(0, MAX_COMINGSOON_FILMS);
      const comingSoonFilms: UtilityCinemaFilm[] = [];
      const base = options.comingSoonProvinceUrl.replace(/\?.*$/, "").replace(/\/$/, "");

      for (let i = 0; i < filmRefs.length; i++) {
        const { idf, title } = filmRefs[i]!;
        if (i > 0) await sleep(COMINGSOON_FILM_DELAY_MS);
        const filmHtml = await fetchHtml(`${base}/?idf=${idf}`, { retries: 1 });
        const parsed = parseCinemaFromComingSoonFilmPage(filmHtml, title);
        if (parsed) comingSoonFilms.push(parsed);
      }

      if (comingSoonFilms.length > 0) {
        sources.push(comingSoonFilms);
        sourceLabels.push("ComingSoon");
      }
    } catch (error) {
      console.warn(
        `  ⚠ ComingSoon cinema non disponibile (${(error as Error).message}); uso solo MYmovies se presente.`,
      );
    }
  }

  if (sources.length === 0) {
    return { films: [], sourceLabels: [] };
  }

  return { films: mergeCinemaFilms(sources), sourceLabels };
}