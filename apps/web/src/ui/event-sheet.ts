import {
  assessEventLocation,
  createEventShareUrl,
  directionsUrl,
  escapeHtml,
  formatEventSchedule,
  getDisplayCategory,
  getEventDisplayTitle,
  getFestivalPinTitle,
  getCategoryMeta,
  isFestivalAppointmentPast,
  getPublicEventPageUrl,
  isHttpUrl,
  linkifyPlainText,
  openHttpUrl,
  type AtlasEvent,
  type FestivalMapGroup,
} from "@atlas/core";
import { bindEventMediaImages, renderEventSheetCover } from "./event-media.js";
import { categoryCoverSeed, renderSheetCategoryCover } from "./category-covers.js";

let onCloseCallback: (() => void) | null = null;

export function setEventSheetOnClose(callback: (() => void) | null): void {
  onCloseCallback = callback;
}

export function closeEventSheet(): void {
  document.getElementById("stableEventOverlay")?.classList.remove("open");
  document.getElementById("stableEventSheet")?.classList.remove("open");
  document.body.classList.remove("atlas-event-sheet-open");
  onCloseCallback?.();
}

export function openEventSheet(
  event: AtlasEvent,
  onSaveInterest: (event: AtlasEvent) => void,
  onShare: (title: string, url: string) => void,
  onToast: (message: string) => void,
  onSuggestImprovement?: (event: AtlasEvent) => void,
): void {
  const content = document.getElementById("stableEventContent");
  const overlay = document.getElementById("stableEventOverlay");
  const sheet = document.getElementById("stableEventSheet");
  if (!content || !overlay || !sheet) return;

  const title = escapeHtml(getEventDisplayTitle(event));
  const location = assessEventLocation(event);
  const venue = escapeHtml(location.placeLabel);
  const description = linkifyPlainText(event.description);
  const { coverHtml } = renderEventSheetCover(event);

  const locationNotice =
    location.warnings.length > 0
      ? `<p class="stable-event-location-notice" role="status">${escapeHtml(location.warnings[0])}</p>`
      : "";

  const directionsAction = location.allowDirections
    ? `<button class="stable-event-action" data-action="directions" type="button"><span>📍</span>Guidami</button>`
    : `<button class="stable-event-action" data-action="no-directions" type="button" title="Posizione non verificata con sufficiente certezza"><span>📍</span>Guidami</button>`;

  const shareUrl = createEventShareUrl(event, window.location.origin + window.location.pathname);
  const officialPageUrl = getPublicEventPageUrl(event.event_url);
  const hasOfficialUrl = Boolean(officialPageUrl);
  const officialAction = hasOfficialUrl
    ? `<button class="stable-event-action" data-action="official" type="button"><span>ℹ️</span>Info</button>`
    : `<button class="stable-event-action" data-action="no-official" type="button"><span>ℹ️</span>Info</button>`;

  const improveAction = onSuggestImprovement
    ? `<button class="stable-event-action" data-action="improve" type="button"><span>✏️</span>Migliora</button>`
    : `<button class="stable-event-action" data-action="access" type="button"><span>🎟</span>Accesso</button>`;

  content.innerHTML = `
    <button class="stable-event-close" type="button" aria-label="Chiudi">×</button>
    ${coverHtml}
    <div class="stable-event-body">
      <h2 class="stable-event-title">${title}</h2>
      <div class="stable-event-facts">
        ${event.start_date ? `<div>📅 ${escapeHtml(formatEventSchedule(event))}</div>` : ""}
        ${venue ? `<div>📍 ${venue}</div>` : ""}
        ${locationNotice}
      </div>
      <div class="stable-event-section">
        <h3>Informazioni</h3>
        <p>${description || "Informazioni essenziali sull'evento."}</p>
      </div>
      <div class="stable-event-actions">
        <button class="stable-event-action reminder" data-action="save" type="button"><span>🔖</span>Ricorda</button>
        ${directionsAction}
        <button class="stable-event-action" data-action="share" type="button"><span>📤</span>Condividi</button>
        ${officialAction}
        ${improveAction}
      </div>
    </div>
  `;

  content.querySelector(".stable-event-close")?.addEventListener("click", closeEventSheet);
  content.querySelector('[data-action="save"]')?.addEventListener("click", () => {
    onSaveInterest(event);
    onToast("Evento salvato. Te lo ricorderemo il giorno prima.");
  });
  content.querySelector('[data-action="share"]')?.addEventListener("click", () => {
    onShare(event.title || "Evento", shareUrl);
  });
  content.querySelector('[data-action="directions"]')?.addEventListener("click", () => {
    openHttpUrl(directionsUrl(location.lat, location.lng));
  });
  content.querySelector('[data-action="no-directions"]')?.addEventListener("click", () => {
    onToast(
      location.warnings[0] ??
        "Indicazioni stradali non disponibili: verifica il luogo con l'organizzatore dell'evento.",
    );
  });
  content.querySelector('[data-action="official"]')?.addEventListener("click", () => {
    if (!openHttpUrl(officialPageUrl)) {
      onToast("Link ufficiale non valido o assente.");
    }
  });
  content.querySelector('[data-action="no-official"]')?.addEventListener("click", () => {
    onToast("Nessuna pagina ufficiale indicata");
  });
  content.querySelector('[data-action="access"]')?.addEventListener("click", () => {
    onToast("Accesso e partecipazione saranno gestiti dal modulo futuro");
  });
  content.querySelector('[data-action="improve"]')?.addEventListener("click", () => {
    onSuggestImprovement?.(event);
  });

  bindEventMediaImages(content);
  overlay.classList.add("open");
  sheet.classList.add("open");
  document.body.classList.add("atlas-event-sheet-open");
}

export function openFestivalEventSheet(
  group: FestivalMapGroup,
  onOpenEvent: (event: AtlasEvent) => void,
  onToast: (message: string) => void,
): void {
  const content = document.getElementById("stableEventContent");
  const overlay = document.getElementById("stableEventOverlay");
  const sheet = document.getElementById("stableEventSheet");
  if (!content || !overlay || !sheet) return;

  const anchor = group.events[0];
  const category = getDisplayCategory(anchor);
  const meta = getCategoryMeta(category);
  const title = escapeHtml(group.label);
  const location = assessEventLocation(anchor);
  const venue = escapeHtml(location.placeLabel);

  const upcoming = group.events
    .filter((event) => !isFestivalAppointmentPast(event))
    .sort((a, b) => (a.start_date ?? "").localeCompare(b.start_date ?? ""));

  const items = upcoming
    .map((event) => {
      const eventTitle = escapeHtml(getFestivalPinTitle(event));
      const schedule = escapeHtml(formatEventSchedule(event));
      const id = escapeHtml(String(event.date_event ?? ""));
      return `<button type="button" class="stable-festival-item" data-event-id="${id}">
        <span class="stable-festival-item-title">${eventTitle}</span>
        <span class="stable-festival-item-date">${schedule}</span>
      </button>`;
    })
    .join("");

  const festivalBadge = `<div class="stable-event-badge" style="color:${meta.color}">${meta.label}</div>`;

  content.innerHTML = `
    <button class="stable-event-close" type="button" aria-label="Chiudi">×</button>
    ${renderSheetCategoryCover(category, categoryCoverSeed(anchor), festivalBadge)}
    <div class="stable-event-body">
      <h2 class="stable-event-title">${title}</h2>
      <div class="stable-event-facts">
        <div>📅 ${upcoming.length} appuntamenti in programma</div>
        ${venue ? `<div>📍 ${venue}</div>` : ""}
      </div>
      <div class="stable-event-section">
        <h3>Programma</h3>
        <div class="stable-festival-list" role="list">${items}</div>
      </div>
      <div class="stable-event-actions">
        <button class="stable-event-action" data-action="festival-info" type="button"><span>ℹ️</span>Pagina ufficiale</button>
      </div>
    </div>
  `;

  content.querySelector(".stable-event-close")?.addEventListener("click", closeEventSheet);
  content.querySelectorAll<HTMLButtonElement>(".stable-festival-item").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.eventId;
      const event = upcoming.find((e) => String(e.date_event) === id);
      if (event) onOpenEvent(event);
    });
  });
  content.querySelector('[data-action="festival-info"]')?.addEventListener("click", () => {
    const url = group.events.map((e) => getPublicEventPageUrl(e.event_url)).find((u) => isHttpUrl(u));
    if (!openHttpUrl(url)) onToast("Nessuna pagina ufficiale indicata per questa manifestazione.");
  });

  overlay.classList.add("open");
  sheet.classList.add("open");
  document.body.classList.add("atlas-event-sheet-open");
}

export function shareEvent(title: string, url: string): void {
  const text = `Ti invito a vedere questo evento: ${title}`;
  if (navigator.share) {
    navigator.share({ title, text, url }).catch(() => {});
  } else {
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, "_blank");
  }
}
