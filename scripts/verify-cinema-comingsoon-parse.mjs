#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { mergeCinemaFilms } from "@atlas/core";
import {
  listComingSoonProvinceFilms,
  parseCinemaFromComingSoonFilmPage,
} from "../packages/collector/dist/utilities/parse-comingsoon.js";
import { parseCinemaFromMyMovies } from "../packages/collector/dist/utilities/parse.js";

const province = readFileSync("/tmp/cs-vt.html", "utf8");
const filmPage = readFileSync("/tmp/cs-film.html", "utf8");
const provMy = readFileSync("/tmp/prov.html", "utf8");

const idfs = listComingSoonProvinceFilms(province);
if (idfs.length < 2) {
  throw new Error(`Attesi almeno 2 film su provincia CS, trovati ${idfs.length}`);
}

const bentornati = parseCinemaFromComingSoonFilmPage(filmPage, "Bentornati al Sud");
if (!bentornati || bentornati.showings.length === 0) {
  throw new Error("Parse pagina film ComingSoon fallito");
}
if (!bentornati.showings.some((s) => s.cinema.includes("Moderno") && s.times.includes("16:00"))) {
  throw new Error(`Orario Moderno atteso 16:00, trovato ${JSON.stringify(bentornati.showings)}`);
}

const my = parseCinemaFromMyMovies(provMy);
const merged = mergeCinemaFilms([my, [bentornati]]);
if (merged.length < 2) {
  throw new Error("Merge MYmovies + CS dovrebbe mantenere almeno 2 titoli distinti");
}

console.log("✓ verify-cinema-comingsoon-parse OK", {
  idfs: idfs.map((f) => f.title),
  showings: bentornati.showings.length,
  merged: merged.length,
});