import {
  buildCinemaVenues,
  escapeHtml,
  filterCinemaFilms,
  filterCinemaVenues,
  filterPharmacies,
  formatUtilitySyncDate,
  getUtilityServicesForEdition,
  mergeCinemaVenuesWithRegistry,
  type AtlasUtilityServiceLink,
  type CinemaViewMode,
  type PharmacyShiftFilter,
  type UtilityCinemaVenue,
  type UtilitySyncSnapshot,
} from "@atlas/core";
import { ACTIVE_ATLAS_EDITION } from "../runtime/edition.js";

export { loadUtilitySyncSnapshot } from "./utility-services-data.js";

function editionUtilityServices() {
  return getUtilityServicesForEdition(ACTIVE_ATLAS_EDITION);
}

export function renderUtilityPanelLoadingHtml(): string {
  return `<p class="utility-services-empty">Caricamento…</p>`;
}

export function mountPharmacyPanel(
  container: HTMLElement,
  snapshot: UtilitySyncSnapshot | null,
): void {
  if (!snapshot?.pharmacies.items.length) {
    const service = editionUtilityServices().find((s) => s.kind === "pharmacy_duty");
    container.innerHTML = service
      ? renderExternalFallback(service, "Farmacie di turno non ancora sincronizzate per questa area.")
      : `<p class="utility-services-empty">Farmacie non disponibili per questa area.</p>`;
    return;
  }

  const state = { shift: "all" as PharmacyShiftFilter, query: "" };
  const service = editionUtilityServices().find((s) => s.kind === "pharmacy_duty");
  const consult = snapshot.pharmacies.consult ?? {
    all: service?.url ?? snapshot.pharmacies.sourceUrl,
  };

  const syncQueryFromInput = (): void => {
    const input = container.querySelector<HTMLInputElement>("[data-pharmacy-search]");
    if (input) state.query = input.value;
  };

  const updatePharmacyResults = (fromSearch = false): void => {
    const input = container.querySelector<HTMLInputElement>("[data-pharmacy-search]");
    const refocusSearch = fromSearch && input !== null;

    syncQueryFromInput();
    const filtered = filterPharmacies(snapshot.pharmacies.items, state);

    if (fromSearch) {
      updatePharmacyResultCount(container, filtered.length);
    } else {
      const lead = container.querySelector("[data-pharmacy-lead]");
      if (lead) {
        lead.outerHTML = renderPharmacyLeadHtml(snapshot, filtered.length);
      }
      container.querySelectorAll("[data-pharmacy-shift]").forEach((button) => {
        const shift = (button as HTMLButtonElement).dataset.pharmacyShift;
        button.classList.toggle("active", shift === state.shift);
      });
    }

    const results = container.querySelector("[data-pharmacy-results]");
    if (results) {
      results.innerHTML = renderPharmacyResultsHtml(filtered);
    }

    if (refocusSearch && input) {
      const cursor = input.selectionStart ?? input.value.length;
      input.focus();
      const pos = Math.min(cursor, input.value.length);
      input.setSelectionRange(pos, pos);
    }
  };

  const renderFull = (): void => {
    syncQueryFromInput();
    const filtered = filterPharmacies(snapshot.pharmacies.items, state);
    container.innerHTML = renderPharmacyPanelContent(snapshot, filtered, state, consult);
    bindPharmacyPanel(container, state, updatePharmacyResults);
  };

  renderFull();
}

export function mountCinemaPanel(container: HTMLElement, snapshot: UtilitySyncSnapshot | null): void {
  if (!snapshot) {
    const service = editionUtilityServices().find((s) => s.kind === "cinema_listings");
    container.innerHTML = service
      ? renderExternalFallback(
          service,
          "Programmazione cinema non ancora sincronizzata per questa area.",
        )
      : `<p class="utility-services-empty">Cinema non disponibile per questa area.</p>`;
    return;
  }

  const syncedVenues = snapshot.cinema.venues ?? buildCinemaVenues(snapshot.cinema.items);
  const venues = mergeCinemaVenuesWithRegistry(syncedVenues);
  const state = { mode: "cinemas" as CinemaViewMode, query: "" };

  const syncQueryFromInput = (): void => {
    const input = container.querySelector<HTMLInputElement>("[data-cinema-search]");
    if (input) state.query = input.value;
  };

  const updateCinemaResults = (fromSearch = false): void => {
    const input = container.querySelector<HTMLInputElement>("[data-cinema-search]");
    const refocusSearch = fromSearch && input && document.activeElement === input;

    syncQueryFromInput();
    const body = container.querySelector("[data-cinema-results]");
    if (body) {
      body.innerHTML = renderCinemaResultsBody(snapshot, venues, state);
    }

    if (refocusSearch && input) {
      const cursor = input.selectionStart ?? input.value.length;
      input.focus();
      const pos = Math.min(cursor, input.value.length);
      input.setSelectionRange(pos, pos);
    }
  };

  const renderFull = (): void => {
    syncQueryFromInput();
    container.innerHTML = renderCinemaPanelContent(snapshot, venues, state);
    bindCinemaPanel(container, state, updateCinemaResults, renderFull);
  };

  renderFull();
}

function renderCinemaVenueCard(venue: UtilityCinemaVenue): string {
  const label = venue.town ? `${venue.cinema} (${venue.town})` : venue.cinema;
  const hasShowtimes = venue.films.length > 0;
  const statusInline = hasShowtimes
    ? ""
    : `<span class="utility-cinema-no-program">· Nessuna programmazione oggi</span>`;
  const titleInner = `${escapeHtml(label)}${statusInline}`;
  const header = venue.url
    ? `<a class="utility-cinema-venue-title" href="${escapeHtml(venue.url)}" target="_blank" rel="noopener noreferrer">${titleInner}</a>`
    : `<strong class="utility-cinema-venue-title">${titleInner}</strong>`;

  const body = hasShowtimes
    ? `<div class="utility-cinema-venue-films">${venue.films
        .map((film) => {
          const title = film.url
            ? `<a class="utility-cinema-film-link" href="${escapeHtml(film.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(film.title)}</a>`
            : `<span class="utility-cinema-film-link">${escapeHtml(film.title)}</span>`;
          return `<div class="utility-cinema-venue-film">${title} <span class="utility-cinema-times">${escapeHtml(film.times.join(", "))}</span></div>`;
        })
        .join("")}</div>`
    : "";

  return `<article class="utility-cinema-venue-card">${header}${body}</article>`;
}

/** Data odierna nel fuso di Roma (YYYY-MM-DD). */
function todayRome(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });
}

function formatDutyDateLabel(isoDate: string): string {
  return new Date(`${isoDate}T12:00:00`).toLocaleDateString("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function renderStaleDataNotice(referenceDate: string | undefined, consultUrl: string): string {
  if (!referenceDate || referenceDate === todayRome()) return "";
  const label = formatDutyDateLabel(referenceDate);
  return `
    <p class="utility-stale-notice" role="alert">
      ⚠️ <strong>Turno non di oggi</strong> — stai vedendo il <strong>${escapeHtml(label)}</strong>.
      Il notturno e le farmacie in elenco possono essere sbagliati finché Pagine Gialle non risponde al sync da PC.
      <a href="${escapeHtml(consultUrl)}" target="_blank" rel="noopener noreferrer">Controlla il turno reale su Pagine Gialle ↗</a>
    </p>
  `;
}

function pharmacyUpdatedLine(snapshot: UtilitySyncSnapshot): string {
  const dutyDate = snapshot.pharmacies.dutyDate;
  const dutyIsToday = !dutyDate || dutyDate === todayRome();
  const pharmacyFetched = snapshot.pharmacies.fetchedAt;
  if (dutyIsToday) {
    return pharmacyFetched
      ? `aggiornato ${escapeHtml(formatUtilitySyncDate(pharmacyFetched))}`
      : `aggiornato ${escapeHtml(formatUtilitySyncDate(snapshot.syncedAt))}`;
  }
  return "serve nuovo sync da PC (Pagine Gialle)";
}

function renderPharmacyLeadHtml(snapshot: UtilitySyncSnapshot, resultCount: number): string {
  const dutyDate = snapshot.pharmacies.dutyDate;
  const dutyLabel = dutyDate ? formatDutyDateLabel(dutyDate) : "oggi";
  return `<p class="utility-services-lead" data-pharmacy-lead>
          Turno del <strong>${escapeHtml(dutyLabel)}</strong> · <span data-pharmacy-result-count>${resultCount}</span> risultati
          · ${pharmacyUpdatedLine(snapshot)}
        </p>`;
}

function updatePharmacyResultCount(container: HTMLElement, count: number): void {
  const counter = container.querySelector("[data-pharmacy-result-count]");
  if (counter) counter.textContent = String(count);
}

function renderPharmacyResultsHtml(items: ReturnType<typeof filterPharmacies>): string {
  if (items.length === 0) {
    return `<p class="utility-services-empty">Nessuna farmacia per questo filtro. Prova un altro turno o cerca un comune.</p>`;
  }
  return `<div class="utility-sync-items">${items
    .map((pharmacy) => {
      const meta = [
        pharmacy.municipality,
        pharmacy.address,
        pharmacy.phone,
        pharmacy.hoursToday ? `oggi ${pharmacy.hoursToday}` : "",
      ]
        .filter(Boolean)
        .join(" · ");
      const inner = `
              <strong class="utility-sync-item-title">${escapeHtml(pharmacy.name)}</strong>
              ${meta ? `<span class="utility-sync-item-meta">${escapeHtml(meta)}</span>` : ""}
            `;
      if (pharmacy.url) {
        return `<a class="utility-sync-item" href="${escapeHtml(pharmacy.url)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
      }
      return `<div class="utility-sync-item">${inner}</div>`;
    })
    .join("")}</div>`;
}

function renderPharmacyPanelContent(
  snapshot: UtilitySyncSnapshot,
  items: ReturnType<typeof filterPharmacies>,
  state: { shift: PharmacyShiftFilter; query: string },
  consult: { all: string; map?: string },
): string {
  const dutyDate = snapshot.pharmacies.dutyDate;
  const staleNotice = renderStaleDataNotice(dutyDate, consult.all);

  const shiftButtons = (["all", "day", "night", "h24"] as const)
    .map((shift) => {
      const labels = { all: "Tutte", day: "Diurno", night: "Notturno", h24: "H24" };
      return `<button type="button" class="utility-chip${state.shift === shift ? " active" : ""}" data-pharmacy-shift="${shift}">${labels[shift]}</button>`;
    })
    .join("");

  const consultLinks = [
    `<a class="utility-sync-source" href="${escapeHtml(consult.all)}" target="_blank" rel="noopener noreferrer">Consulta tutte le opzioni su Pagine Gialle ↗</a>`,
    consult.map
      ? `<a class="utility-sync-source utility-sync-source-secondary" href="${escapeHtml(consult.map)}" target="_blank" rel="noopener noreferrer">Mappa farmacie di turno ↗</a>`
      : "",
  ].join("");

  return `
    <div class="utility-services-list" data-utility-panel="pharmacy">
      <div class="utility-panel-sticky">
        ${staleNotice}
        ${renderPharmacyLeadHtml(snapshot, items.length)}
        <div class="utility-panel-toolbar">
          <div class="utility-chip-row" role="group" aria-label="Fascia oraria">${shiftButtons}</div>
          <label class="utility-search">
            <span class="utility-search-label">Cerca comune o farmacia</span>
            <input
              type="text"
              class="utility-search-input"
              data-pharmacy-search
              placeholder="Es. Viterbo, Montefiascone…"
              value="${escapeHtml(state.query)}"
              autocomplete="off"
              autocorrect="off"
              spellcheck="false"
              enterkeyhint="search"
            />
          </label>
        </div>
      </div>
      <div class="utility-panel-scroll-body" aria-label="Elenco farmacie">
        <div data-pharmacy-results>${renderPharmacyResultsHtml(items)}</div>
        <div class="utility-consult-links">${consultLinks}</div>
      </div>
    </div>
  `;
}

function renderCinemaResultsBody(
  snapshot: UtilitySyncSnapshot,
  venues: UtilityCinemaVenue[],
  state: { mode: CinemaViewMode; query: string },
): string {
  if (state.mode === "cinemas") {
    const filteredVenues = filterCinemaVenues(venues, state.query);
    if (filteredVenues.length === 0) {
      return `<p class="utility-services-empty">Nessun cinema trovato. Prova un altro comune o apri MYmovies.</p>`;
    }
    return `<div class="utility-cinema-venues">${filteredVenues.map((venue) => renderCinemaVenueCard(venue)).join("")}</div>`;
  }
  const filteredFilms = filterCinemaFilms(snapshot.cinema.items, state.query);
  if (filteredFilms.length === 0) {
    return `<p class="utility-services-empty">Nessun film trovato per questa ricerca.</p>`;
  }
  return `<div class="utility-cinema-films">${filteredFilms
    .map((film) => {
      const showings = film.showings
        .map((showing) => {
          const label = showing.town ? `${showing.cinema} (${showing.town})` : showing.cinema;
          const inner = `<span class="utility-cinema-venue">${escapeHtml(label)}</span> <span class="utility-cinema-times">${escapeHtml(showing.times.join(", "))}</span>`;
          if (showing.url) {
            return `<a class="utility-cinema-showing" href="${escapeHtml(showing.url)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
          }
          return `<div class="utility-cinema-showing">${inner}</div>`;
        })
        .join("");
      const title = film.url
        ? `<a class="utility-sync-item-title utility-cinema-title" href="${escapeHtml(film.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(film.title)}</a>`
        : `<strong class="utility-sync-item-title utility-cinema-title">${escapeHtml(film.title)}</strong>`;
      return `<article class="utility-cinema-film">${title}<div class="utility-cinema-showings">${showings}</div></article>`;
    })
    .join("")}</div>`;
}

function renderCinemaPanelContent(
  snapshot: UtilitySyncSnapshot,
  venues: UtilityCinemaVenue[],
  state: { mode: CinemaViewMode; query: string },
): string {
  const updated = formatUtilitySyncDate(snapshot.syncedAt);
  const service = editionUtilityServices().find((s) => s.kind === "cinema_listings");
  const sourceUrl = service?.url ?? snapshot.cinema.sourceUrl;
  const modeButtons = `
    <button type="button" class="utility-chip${state.mode === "cinemas" ? " active" : ""}" data-cinema-mode="cinemas">Per cinema</button>
    <button type="button" class="utility-chip${state.mode === "films" ? " active" : ""}" data-cinema-mode="films">Per film</button>
  `;
  const searchLabel =
    state.mode === "cinemas" ? "Cerca cinema o comune" : "Cerca film o sala";
  const searchPlaceholder =
    state.mode === "cinemas"
      ? "Es. Moderno, Bolsena, Gallery…"
      : "Es. Odissea, Spider-Man…";

  return `
    <div class="utility-services-list" data-utility-panel="cinema">
      <div class="utility-panel-sticky">
        <p class="utility-services-lead">
          ${venues.length} sale in provincia · aggiornato ${escapeHtml(updated)}
        </p>
        <div class="utility-panel-toolbar">
          <div class="utility-chip-row" role="group" aria-label="Vista cinema">${modeButtons}</div>
          <label class="utility-search">
            <span class="utility-search-label">${searchLabel}</span>
            <input
              type="text"
              class="utility-search-input"
              data-cinema-search
              placeholder="${escapeHtml(searchPlaceholder)}"
              value="${escapeHtml(state.query)}"
              autocomplete="off"
              autocorrect="off"
              spellcheck="false"
              enterkeyhint="search"
            />
          </label>
        </div>
      </div>
      <div class="utility-panel-scroll-body" aria-label="Elenco cinema">
        <div data-cinema-results>${renderCinemaResultsBody(snapshot, venues, state)}</div>
        <a class="utility-sync-source" href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">
          Programmazione completa su ${escapeHtml(snapshot.cinema.sourceLabel)} ↗
        </a>
      </div>
    </div>
  `;
}

type UtilityPanelAbortTarget = HTMLElement & { _utilityPanelAbort?: AbortController };

function replaceUtilityPanelListeners(container: HTMLElement): AbortController {
  const target = container as UtilityPanelAbortTarget;
  target._utilityPanelAbort?.abort();
  const controller = new AbortController();
  target._utilityPanelAbort = controller;
  return controller;
}

function bindPharmacyPanel(
  container: HTMLElement,
  state: { shift: PharmacyShiftFilter; query: string },
  updateResults: (fromSearch?: boolean) => void,
): void {
  const signal = replaceUtilityPanelListeners(container).signal;

  container.addEventListener(
    "click",
    (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-pharmacy-shift]");
      if (!button) return;
      state.shift = button.dataset.pharmacyShift as PharmacyShiftFilter;
      updateResults();
    },
    { signal },
  );

  container.addEventListener(
    "input",
    (event) => {
      const target = event.target as HTMLElement;
      if (!target.matches("[data-pharmacy-search]")) return;
      state.query = (target as HTMLInputElement).value;
      updateResults(true);
    },
    { signal },
  );
}

function bindCinemaPanel(
  container: HTMLElement,
  state: { mode: CinemaViewMode; query: string },
  updateResults: (fromSearch?: boolean) => void,
  renderFull: () => void,
): void {
  const signal = replaceUtilityPanelListeners(container).signal;

  container.addEventListener(
    "click",
    (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-cinema-mode]");
      if (!button) return;
      state.mode = button.dataset.cinemaMode as CinemaViewMode;
      state.query = "";
      renderFull();
    },
    { signal },
  );

  container.addEventListener(
    "input",
    (event) => {
      const target = event.target as HTMLElement;
      if (!target.matches("[data-cinema-search]")) return;
      state.query = (target as HTMLInputElement).value;
      updateResults(true);
    },
    { signal },
  );
}

function renderExternalFallback(service: AtlasUtilityServiceLink, message: string): string {
  return `
    <div class="utility-services-list">
      <p class="utility-services-lead">${escapeHtml(message)}</p>
      <a
        class="utility-service-item"
        href="${escapeHtml(service.url)}"
        target="_blank"
        rel="noopener noreferrer"
        data-utility-id="${escapeHtml(service.id)}"
      >
        <span class="utility-service-icon" aria-hidden="true">${service.icon}</span>
        <span class="utility-service-copy">
          <strong class="utility-service-label">${escapeHtml(service.label)}</strong>
          <span class="utility-service-desc">${escapeHtml(service.description)}</span>
          <span class="utility-service-provider">${escapeHtml(service.provider)}</span>
        </span>
        <span class="utility-service-arrow" aria-hidden="true">↗</span>
      </a>
    </div>
  `;
}
