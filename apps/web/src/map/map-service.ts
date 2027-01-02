import L from "leaflet";
import "leaflet.markercluster";
import {
  MAP_TILE_ATTRIBUTION,
  MAP_TILE_SUBDOMAINS,
  MAP_TILE_URL,
  buildMapMarkerPlacements,
  assessEventLocation,
  escapeHtml,
  formatEventSchedule,
  formatFestivalListDate,
  getDisplayCategory,
  getEventDisplayTitle,
  getFestivalPinTitle,
  FESTIVAL_MAP_TOOLTIP_PREVIEW_MAX,
  isFestivalAppointmentPast,
  getPublicEventImageUrl,
  ATLAS_MAP_TOOLTIP_CLASS,
  createAtlasDraftMarkerIcon,
  createAtlasExperienceMarkerIcon,
  createAtlasMapMarkerIcon,
  getMapUiScale,
  type AtlasEvent,
  type AtlasExperience,
  type FestivalMapGroup,
} from "@atlas/core";
import { ACTIVE_ATLAS_EDITION } from "../runtime/edition.js";
import { createAtlasMarkerClusterGroup } from "./marker-cluster.js";
import { renderMapTooltipCategoryCover } from "../ui/event-media.js";

export class MapService {
  private map: L.Map;
  private eventLayer = createAtlasMarkerClusterGroup();
  private experienceLayer = L.layerGroup();
  private draftMarker: L.Marker | null = null;
  private userMarker: L.CircleMarker | null = null;

  constructor(
    private onDraftPosition: (lat: number, lng: number) => void,
    private onOpenEvent: (event: AtlasEvent, festivalGroup?: FestivalMapGroup) => void,
  ) {
    this.map = L.map("map").setView(ACTIVE_ATLAS_EDITION.mapCenter, ACTIVE_ATLAS_EDITION.mapZoom);
    L.tileLayer(MAP_TILE_URL, {
      attribution: MAP_TILE_ATTRIBUTION,
      subdomains: [...MAP_TILE_SUBDOMAINS],
    }).addTo(this.map);
    this.eventLayer.addTo(this.map);
    this.experienceLayer.addTo(this.map);

    this.map.on("click", (e) => this.onDraftPosition(e.latlng.lat, e.latlng.lng));
  }

  private createMarkerIcon(category: string): L.DivIcon {
    return L.divIcon({
      className: "",
      ...createAtlasMapMarkerIcon(category),
    });
  }

  private createDraftIcon(): L.DivIcon {
    return L.divIcon({
      className: "",
      ...createAtlasDraftMarkerIcon(),
    });
  }

  private createExperienceIcon(category: string): L.DivIcon {
    return L.divIcon({ className: "", ...createAtlasExperienceMarkerIcon(category) });
  }

  private createTooltip(event: AtlasEvent, festivalGroup?: FestivalMapGroup): string {
    const location = assessEventLocation(event);

    if (festivalGroup && festivalGroup.events.length > 1) {
      const title = escapeHtml(festivalGroup.label);
      const upcoming = festivalGroup.events
        .filter((item) => !isFestivalAppointmentPast(item))
        .sort((a, b) => (a.start_date ?? "").localeCompare(b.start_date ?? ""));
      const preview = upcoming.slice(0, FESTIVAL_MAP_TOOLTIP_PREVIEW_MAX);
      const hidden = upcoming.length - preview.length;
      const rows = preview
        .map((item) => {
          const date = escapeHtml(formatFestivalListDate(item.start_date));
          const pinTitle = escapeHtml(getFestivalPinTitle(item));
          return `<li class="event-preview-compact-row">
            <span class="event-preview-compact-date">${date}</span>
            <span class="event-preview-compact-title">${pinTitle}</span>
          </li>`;
        })
        .join("");
      const more =
        hidden > 0
          ? `<li class="event-preview-compact-more">+ altri ${hidden} appuntamenti in programma</li>`
          : "";
      const emptyUpcoming =
        preview.length === 0
          ? `<li class="event-preview-compact-more">Nessun appuntamento in arrivo</li>`
          : "";

      return `
        <div class="event-preview event-preview-festival-compact">
          <strong>${title}</strong>
          <span class="event-preview-compact-hint">${upcoming.length} appuntamenti in programma</span>
          <ul class="event-preview-compact-list">${rows || emptyUpcoming}${more}</ul>
          <p class="event-preview-compact-cta">Per dettagli clicca sul pin</p>
        </div>
      `;
    }

    const title = escapeHtml(getEventDisplayTitle(event));
    const venue = escapeHtml(location.placeLabel);
    const categoryCover = renderMapTooltipCategoryCover(event);
    const mediaUrl = getPublicEventImageUrl(event.image_url, event.event_url);
    const image = mediaUrl
      ? `<img src="${escapeHtml(mediaUrl)}" alt="${title}" referrerpolicy="no-referrer" loading="lazy" onerror="this.remove()">`
      : categoryCover;

    return `
      <div class="event-preview">
        ${image}
        <strong>${title}</strong>
        <span class="event-preview-date">${escapeHtml(formatEventSchedule(event))}</span>
        ${venue ? `<span class="event-preview-venue">${venue}</span>` : ""}
        ${
          !location.allowDirections
            ? `<span class="event-preview-location-hint">Posizione da confermare — navigatore non disponibile</span>`
            : ""
        }
      </div>
    `;
  }

  setDraftPosition(lat: number, lng: number): void {
    if (this.draftMarker) this.map.removeLayer(this.draftMarker);
    this.draftMarker = L.marker([lat, lng], { icon: this.createDraftIcon() })
      .addTo(this.map)
      .bindPopup("Posizione selezionata per il nuovo evento")
      .openPopup();
  }

  clearDraftMarker(): void {
    if (this.draftMarker) {
      this.map.removeLayer(this.draftMarker);
      this.draftMarker = null;
    }
  }

  renderEvents(events: AtlasEvent[], deepLinkEventId: string | null): number {
    this.eventLayer.clearLayers();
    const placements = buildMapMarkerPlacements(events);

    for (const placement of placements) {
      const { event, lat, lng, festivalGroup } = placement;
      const marker = L.marker([lat, lng], {
        icon: this.createMarkerIcon(getDisplayCategory(event)),
      });
      marker.bindTooltip(() => this.createTooltip(event, festivalGroup), {
        className: festivalGroup
          ? `${ATLAS_MAP_TOOLTIP_CLASS} atlas-festival-tooltip`
          : ATLAS_MAP_TOOLTIP_CLASS,
        direction: "top",
        offset: [0, -8],
        opacity: 0.98,
        sticky: true,
        interactive: false,
      });
      marker.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        this.onOpenEvent(event, festivalGroup);
      });
      this.eventLayer.addLayer(marker);

      if (deepLinkEventId && event.date_event && deepLinkEventId === String(event.date_event)) {
        this.map.setView([lat, lng], 14);
        setTimeout(() => this.onOpenEvent(event), 500);
      }
    }

    return placements.length;
  }

  renderExperiences(
    experiences: AtlasExperience[],
    onOpenExperience?: (experience: AtlasExperience) => void,
  ): number {
    this.experienceLayer.clearLayers();
    for (const experience of experiences) {
      if (!Number.isFinite(experience.lat) || !Number.isFinite(experience.lng)) continue;
      const marker = L.marker([experience.lat!, experience.lng!], {
        icon: this.createExperienceIcon(experience.category),
      });
      marker.bindTooltip(
        `<div class="event-preview"><strong>${escapeHtml(experience.title)}</strong><span class="event-preview-date">♻️ Esperienza sempre prenotabile</span>${experience.municipality ? `<span class="event-preview-venue">${escapeHtml(experience.municipality)}</span>` : ""}</div>`,
        { className: ATLAS_MAP_TOOLTIP_CLASS, direction: "top", offset: [0, -8], opacity: 0.98 },
      );
      if (onOpenExperience) {
        marker.on("click", (e) => {
          L.DomEvent.stopPropagation(e);
          onOpenExperience(experience);
        });
      }
      this.experienceLayer.addLayer(marker);
    }
    return this.experienceLayer.getLayers().length;
  }

  fitToCoordinates(coordinates: [number, number][]): void {
    if (coordinates.length === 1) {
      this.map.setView(coordinates[0], 14);
    } else if (coordinates.length > 1) {
      this.map.fitBounds(coordinates, { padding: [45, 45], maxZoom: 14 });
    }
  }

  flyToUser(lat: number, lng: number, radiusKm?: number): void {
    if (this.userMarker) this.map.removeLayer(this.userMarker);
    const pinRadius = Math.round(getMapUiScale().markerSizePx * 0.18);
    this.userMarker = L.circleMarker([lat, lng], {
      radius: pinRadius,
      color: "#ffffff",
      weight: 3,
      fillColor: "#db2777",
      fillOpacity: 1,
    }).addTo(this.map);
    this.userMarker.bindPopup("Sei qui").openPopup();

    if (radiusKm && radiusKm > 0) {
      this.setNearRadiusCircle(lat, lng, radiusKm);
      const circle = L.circle([lat, lng], { radius: radiusKm * 1000 });
      this.map.fitBounds(circle.getBounds(), { padding: [48, 48], maxZoom: 12 });
    } else {
      this.map.invalidateSize(true);
      this.map.flyTo([lat, lng], 14, { animate: true, duration: 0.8 });
    }
  }

  private nearCircle: L.Circle | null = null;

  setNearRadiusCircle(lat: number, lng: number, radiusKm: number): void {
    if (this.nearCircle) this.map.removeLayer(this.nearCircle);
    this.nearCircle = L.circle([lat, lng], {
      radius: radiusKm * 1000,
      color: "#db2777",
      weight: 2,
      dashArray: "6 4",
      fillColor: "#db2777",
      fillOpacity: 0.1,
    }).addTo(this.map);
  }

  clearNearRadiusCircle(): void {
    if (this.nearCircle) {
      this.map.removeLayer(this.nearCircle);
      this.nearCircle = null;
    }
  }

  fitBoundsWithUserAndEvents(
    userLat: number,
    userLng: number,
    coordinates: [number, number][],
    radiusKm: number,
  ): void {
    const bounds = L.latLngBounds([[userLat, userLng]]);
    for (const [lat, lng] of coordinates) bounds.extend([lat, lng]);
    const circle = L.circle([userLat, userLng], { radius: radiusKm * 1000 });
    const circleBounds = circle.getBounds();
    bounds.extend(circleBounds.getSouthWest());
    bounds.extend(circleBounds.getNorthEast());
    this.map.fitBounds(bounds, { padding: [52, 52], maxZoom: 13 });
  }

  invalidateSize(): void {
    this.map.invalidateSize();
  }
}
