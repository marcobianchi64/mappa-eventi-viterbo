import { escapeHtml } from "@atlas/core";
import {
  type AtlasOrganizer,
  type OrganizerOutreachStatus,
  updateOrganizerOutreachStatus,
} from "@atlas/supabase-client";

export interface OrganizerFilters {
  territoryId: string;
  province: string;
  outreach: string;
  q: string;
}

export const DEFAULT_ORGANIZER_FILTERS: OrganizerFilters = {
  territoryId: "IT-VT",
  province: "",
  outreach: "",
  q: "",
};

const OUTREACH_LABELS: Record<OrganizerOutreachStatus, string> = {
  listed: "In elenco",
  queued: "In coda invio",
  contacted: "Contattata",
  responded: "Ha risposto",
  partner: "Partner",
  opted_out: "Opt-out",
  invalid: "Dato non valido",
};

const OUTREACH_ORDER: OrganizerOutreachStatus[] = [
  "listed",
  "queued",
  "contacted",
  "responded",
  "partner",
  "opted_out",
  "invalid",
];

export function filterOrganizers(
  rows: AtlasOrganizer[],
  filters: OrganizerFilters,
): AtlasOrganizer[] {
  const q = filters.q.trim().toLowerCase();
  return rows.filter((row) => {
    if (filters.territoryId && row.territory_id !== filters.territoryId) return false;
    if (filters.province && row.province_code !== filters.province) return false;
    if (filters.outreach && row.outreach_status !== filters.outreach) return false;
    if (!q) return true;
    const hay = `${row.name} ${row.municipality} ${row.email ?? ""}`.toLowerCase();
    return hay.includes(q);
  });
}

export function normalizeOrganizerFilters(
  all: AtlasOrganizer[],
  filters: OrganizerFilters,
): OrganizerFilters {
  const next = { ...filters };
  if (next.territoryId) {
    const valid = new Set(
      all.filter((r) => r.territory_id === next.territoryId).map((r) => r.province_code),
    );
    if (next.province && !valid.has(next.province)) next.province = "";
  }
  return next;
}

function provincesForFilters(all: AtlasOrganizer[], filters: OrganizerFilters): string[] {
  const base = filters.territoryId
    ? all.filter((r) => r.territory_id === filters.territoryId)
    : all;
  return [...new Set(base.map((r) => r.province_code))].sort();
}

function renderStatsHtml(all: AtlasOrganizer[], filters: OrganizerFilters): string {
  const filtered = filterOrganizers(all, filters);
  const vtCount = all.filter((r) => r.territory_id === "IT-VT").length;
  return `
    <div class="stat"><strong>${all.length}</strong><span>Totale Lazio</span></div>
    <div class="stat"><strong>${vtCount}</strong><span>Pilota VT</span></div>
    <div class="stat"><strong>${filtered.length}</strong><span>Righe filtrate</span></div>
  `;
}

function renderListHtml(all: AtlasOrganizer[], filters: OrganizerFilters): string {
  const filtered = filterOrganizers(all, filters);
  if (!filtered.length) return `<p class="small">Nessun risultato con i filtri attuali.</p>`;
  return filtered.map((row) => renderOrganizerRow(row)).join("");
}

export function renderOrganizersPanelHtml(
  all: AtlasOrganizer[],
  filters: OrganizerFilters,
): string {
  const provinces = provincesForFilters(all, filters);

  return `
    <h2>Organizzatori — outreach</h2>
    <p class="small">Anagrafica Pro Loco e associazioni (tabella <code>organizers</code>). Uso interno: contatti PEC, sito, stato outreach. Non compare sulla mappa pubblica.</p>
    <div class="stats" data-organizers-stats>${renderStatsHtml(all, filters)}</div>
    <div class="registry-filters card">
      <label>Ricerca
        <input type="search" data-organizers-q placeholder="Nome, comune, email…" value="${escapeHtml(filters.q)}" />
      </label>
      <label>Territorio
        <select data-organizers-territory>
          <option value="IT-VT"${filters.territoryId === "IT-VT" ? " selected" : ""}>Viterbo (IT-VT)</option>
          <option value=""${filters.territoryId === "" ? " selected" : ""}>Tutto il Lazio</option>
        </select>
      </label>
      <label>Provincia
        <select data-organizers-province>
          <option value="">Tutte</option>
          ${provinces
            .map(
              (p) =>
                `<option value="${escapeHtml(p)}"${filters.province === p ? " selected" : ""}>${escapeHtml(p)}</option>`,
            )
            .join("")}
        </select>
      </label>
      <label>Stato outreach
        <select data-organizers-outreach>
          <option value="">Tutti</option>
          ${OUTREACH_ORDER.map(
            (s) =>
              `<option value="${s}"${filters.outreach === s ? " selected" : ""}>${OUTREACH_LABELS[s]}</option>`,
          ).join("")}
        </select>
      </label>
      <button type="button" class="primary" data-organizers-export style="width:auto">Esporta CSV (filtrati)</button>
    </div>
    <div class="places-list" data-organizers-list>${renderListHtml(all, filters)}</div>
  `;
}

export function patchOrganizersView(
  panel: HTMLElement,
  all: AtlasOrganizer[],
  filters: OrganizerFilters,
): void {
  const stats = panel.querySelector("[data-organizers-stats]");
  if (stats) stats.innerHTML = renderStatsHtml(all, filters);
  const list = panel.querySelector("[data-organizers-list]");
  if (list) list.innerHTML = renderListHtml(all, filters);
  bindOrganizerOutreachActions(panel, all, () => patchOrganizersView(panel, all, filters));
}

function syncProvinceSelect(panel: HTMLElement, all: AtlasOrganizer[], filters: OrganizerFilters): void {
  const select = panel.querySelector<HTMLSelectElement>("[data-organizers-province]");
  if (!select) return;
  const provinces = provincesForFilters(all, filters);
  const value = provinces.includes(filters.province) ? filters.province : "";
  select.innerHTML =
    `<option value="">Tutte</option>` +
    provinces
      .map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`)
      .join("");
  select.value = value;
}

function renderOrganizerRow(row: AtlasOrganizer): string {
  const emailCell = row.email
    ? `<a href="mailto:${escapeHtml(row.email)}">${escapeHtml(row.email)}</a>`
    : `<span class="small">—</span>`;
  const siteCell = row.website_url
    ? `<a href="${escapeHtml(row.website_url)}" target="_blank" rel="noopener noreferrer">Sito</a>`
    : "";
  return `
    <article class="place-row" data-organizer-id="${escapeHtml(row.id)}">
      <div>
        <strong>${escapeHtml(row.name)}</strong>
        <span>${escapeHtml(row.municipality)} · ${escapeHtml(row.province_code)}</span>
        ${row.address ? `<span>${escapeHtml(row.address)}</span>` : ""}
        <small>${emailCell} ${siteCell}</small>
      </div>
      <label>Outreach
        <select data-organizer-outreach data-organizer-id="${escapeHtml(row.id)}">
          ${OUTREACH_ORDER.map(
            (status) =>
              `<option value="${status}"${row.outreach_status === status ? " selected" : ""}>${OUTREACH_LABELS[status]}</option>`,
          ).join("")}
        </select>
      </label>
    </article>`;
}

function readFiltersFromPanel(panel: HTMLElement): OrganizerFilters {
  return {
    territoryId: panel.querySelector<HTMLSelectElement>("[data-organizers-territory]")?.value ?? "IT-VT",
    province: panel.querySelector<HTMLSelectElement>("[data-organizers-province]")?.value ?? "",
    outreach: panel.querySelector<HTMLSelectElement>("[data-organizers-outreach]")?.value ?? "",
    q: panel.querySelector<HTMLInputElement>("[data-organizers-q]")?.value ?? "",
  };
}

function bindOrganizerOutreachActions(
  panel: HTMLElement,
  all: AtlasOrganizer[],
  onSaved: () => void,
): void {
  panel.querySelectorAll<HTMLSelectElement>("[data-organizer-outreach]").forEach((select) => {
    select.addEventListener("change", () => {
      const id = select.dataset.organizerId;
      const status = select.value as OrganizerOutreachStatus;
      if (!id) return;
      const row = all.find((r) => r.id === id);
      const previous = row?.outreach_status ?? select.value;
      select.disabled = true;
      void updateOrganizerOutreachStatus(id, status)
        .then(() => {
          if (row) row.outreach_status = status;
          onSaved();
        })
        .catch((error: unknown) => {
          select.value = previous;
          window.alert(`Salvataggio non riuscito: ${(error as Error).message}`);
        })
        .finally(() => {
          select.disabled = false;
        });
    });
  });
}

export function bindOrganizersPanel(
  panel: HTMLElement,
  all: AtlasOrganizer[],
  getFilters: () => OrganizerFilters,
  setFilters: (filters: OrganizerFilters) => void,
): void {
  let searchTimer: ReturnType<typeof setTimeout> | null = null;

  const applyFilters = (territoryChanged = false) => {
    let filters = normalizeOrganizerFilters(all, readFiltersFromPanel(panel));
    if (territoryChanged) {
      syncProvinceSelect(panel, all, filters);
      const province = panel.querySelector<HTMLSelectElement>("[data-organizers-province]")?.value ?? "";
      filters = { ...filters, province };
      filters = normalizeOrganizerFilters(all, filters);
    }
    setFilters(filters);
    patchOrganizersView(panel, all, filters);
  };

  panel.querySelector<HTMLInputElement>("[data-organizers-q]")?.addEventListener("input", () => {
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(() => applyFilters(false), 200);
  });
  panel.querySelector<HTMLSelectElement>("[data-organizers-territory]")?.addEventListener("change", () =>
    applyFilters(true),
  );
  panel.querySelector<HTMLSelectElement>("[data-organizers-province]")?.addEventListener("change", () =>
    applyFilters(false),
  );
  panel.querySelector<HTMLSelectElement>("[data-organizers-outreach]")?.addEventListener("change", () =>
    applyFilters(false),
  );

  panel.querySelector("[data-organizers-export]")?.addEventListener("click", () => {
    const filters = normalizeOrganizerFilters(all, readFiltersFromPanel(panel));
    downloadOrganizersCsv(filterOrganizers(all, filters));
  });

  bindOrganizerOutreachActions(panel, all, () => {
    patchOrganizersView(panel, all, getFilters());
  });
}

function downloadOrganizersCsv(rows: AtlasOrganizer[]): void {
  const header = ["name", "municipality", "province_code", "email", "website_url", "outreach_status"];
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const lines = [
    header.join(";"),
    ...rows.map((r) =>
      [r.name, r.municipality, r.province_code, r.email ?? "", r.website_url ?? "", r.outreach_status]
        .map(escape)
        .join(";"),
    ),
  ];
  const blob = new Blob(["\uFEFF", lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `organizers-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}