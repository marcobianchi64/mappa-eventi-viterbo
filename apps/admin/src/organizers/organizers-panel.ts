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

export function renderOrganizersPanelHtml(
  all: AtlasOrganizer[],
  filters: OrganizerFilters,
): string {
  const filtered = filterOrganizers(all, filters);
  const vtCount = all.filter((r) => r.territory_id === "IT-VT").length;
  const provinces = [...new Set(all.map((r) => r.province_code))].sort();

  const rowsHtml = filtered.length
    ? filtered.map((row) => renderOrganizerRow(row)).join("")
    : `<p class="small">Nessun risultato con i filtri attuali.</p>`;

  return `
    <h2>Organizzatori — outreach</h2>
    <p class="small">Anagrafica Pro Loco e associazioni (tabella <code>organizers</code>). Uso interno: contatti PEC, sito, stato outreach. Non compare sulla mappa pubblica.</p>
    <div class="stats">
      <div class="stat"><strong>${all.length}</strong><span>Totale Lazio</span></div>
      <div class="stat"><strong>${vtCount}</strong><span>Pilota VT</span></div>
      <div class="stat"><strong>${filtered.length}</strong><span>Righe filtrate</span></div>
    </div>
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
    <div class="places-list" data-organizers-list>${rowsHtml}</div>
  `;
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

export function bindOrganizersPanel(
  panel: HTMLElement,
  all: AtlasOrganizer[],
  filters: OrganizerFilters,
  onFiltersChange: (filters: OrganizerFilters) => void,
): void {
  const readFilters = (): OrganizerFilters => ({
    territoryId: panel.querySelector<HTMLSelectElement>("[data-organizers-territory]")?.value ?? "IT-VT",
    province: panel.querySelector<HTMLSelectElement>("[data-organizers-province]")?.value ?? "",
    outreach: panel.querySelector<HTMLSelectElement>("[data-organizers-outreach]")?.value ?? "",
    q: panel.querySelector<HTMLInputElement>("[data-organizers-q]")?.value ?? "",
  });

  const applyFilters = () => onFiltersChange(readFilters());

  panel.querySelector<HTMLInputElement>("[data-organizers-q]")?.addEventListener("input", () => {
    applyFilters();
  });
  panel.querySelector<HTMLSelectElement>("[data-organizers-territory]")?.addEventListener("change", applyFilters);
  panel.querySelector<HTMLSelectElement>("[data-organizers-province]")?.addEventListener("change", applyFilters);
  panel.querySelector<HTMLSelectElement>("[data-organizers-outreach]")?.addEventListener("change", applyFilters);

  panel.querySelector("[data-organizers-export]")?.addEventListener("click", () => {
    const rows = filterOrganizers(all, filters);
    downloadOrganizersCsv(rows);
  });

  panel.querySelectorAll<HTMLSelectElement>("[data-organizer-outreach]").forEach((select) => {
    select.addEventListener("change", () => {
      const id = select.dataset.organizerId;
      const status = select.value as OrganizerOutreachStatus;
      if (!id) return;
      select.disabled = true;
      void updateOrganizerOutreachStatus(id, status)
        .then(() => {
          const row = all.find((r) => r.id === id);
          if (row) row.outreach_status = status;
        })
        .catch((error: unknown) => {
          select.disabled = false;
          window.alert(`Salvataggio non riuscito: ${(error as Error).message}`);
        })
        .finally(() => {
          select.disabled = false;
        });
    });
  });
}

function downloadOrganizersCsv(rows: AtlasOrganizer[]): void {
  const header = ["name", "municipality", "province_code", "email", "website_url", "outreach_status"];
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const lines = [
    header.join(","),
    ...rows.map((r) =>
      [r.name, r.municipality, r.province_code, r.email ?? "", r.website_url ?? "", r.outreach_status]
        .map(escape)
        .join(","),
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `organizers-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}