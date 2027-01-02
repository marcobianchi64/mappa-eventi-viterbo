export type {
  AtlasEvent,
  EventCategory,
  EventSubmission,
  ReviewStatus,
  DateRangeKey,
  SavedInterest,
  DateRangeWindow,
  CategoryMeta,
} from "./types/event.js";

export type { Territory, TerritoryLevel } from "./types/territory.js";
export type {
  AtlasSource,
  SourceType,
  AcquisitionMode,
  SourceReliability,
  SourceStatus,
  SourceInput,
} from "./types/source.js";
export type {
  EventSubmissionInput,
  EventSubmissionRecord,
  SubmissionKind,
  SubmissionStatus,
  ContactType,
} from "./types/submission.js";

export {
  ATLAS_VERSION,
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  MAP_TILE_URL,
  MAP_TILE_ATTRIBUTION,
  MAP_TILE_SUBDOMAINS,
  CATEGORY_META,
  DATE_RANGE_LABELS,
  DEFAULT_DATE_RANGE,
  INTERESTS_STORAGE_KEY,
  MANUAL_DISCOVERY_SOURCE_ID,
  DEFAULT_OPS_WHATSAPP,
} from "./constants.js";

export {
  ATLAS_EDITION,
  ATLAS_EDITION_CATALOG,
  DEFAULT_ATLAS_EDITION_ID,
  VITERBO_EDITION,
  TERNI_EDITION,
  ITALIA_EDITION,
  getAtlasEdition,
  getEditionListTitle,
  getEditionTerritoryLabel,
  type AtlasEdition,
} from "./atlas-edition.js";

export { resolveAtlasEditionId, resolveAtlasEdition } from "./atlas-runtime.js";

export type { AtlasGeoContext } from "./atlas-geo.js";
export { slugifyTerritoryName } from "./atlas-geo.js";

export {
  ATLAS_UTILITY_SERVICE_CATALOG,
  ATLAS_EDITION_UTILITY_SERVICE_IDS,
  getUtilityServicesForEdition,
  resolveUtilityServiceUrl,
  type AtlasUtilityServiceDefinition,
  type AtlasUtilityServiceKind,
  type AtlasUtilityServiceLink,
  type AtlasUtilityServiceMode,
  type AtlasUtilityResolution,
} from "./atlas-services.js";

export {
  UTILITY_SYNC_DATA_PATH,
  formatUtilitySyncDate,
  utilitySyncDataUrl,
  type UtilityCinemaFilm,
  type UtilityCinemaShowing,
  type UtilityCinemaVenue,
  type UtilityPharmacyConsultation,
  type UtilityPharmacyEntry,
  type UtilitySyncSection,
  type UtilitySyncSnapshot,
} from "./atlas-utility-sync.js";

export {
  mergeUtilitySnapshots,
  mergeUtilitySnapshotsForPublish,
  utilityTodayRome,
  type UtilitySnapshotPublishMergeOptions,
} from "./utility-snapshot-merge.js";

export {
  buildCinemaVenues,
  mergeCinemaFilms,
  classifyPharmacyShifts,
  filterCinemaFilms,
  filterCinemaVenues,
  filterPharmacies,
  listCinemaTowns,
  pharmacyMatchesShift,
  type CinemaViewMode,
  type PharmacyShiftFilter,
} from "./atlas-utility-filters.js";

export {
  ATLAS_CINEMA_PLACES_VT,
  checkCinemaCoverage,
  countCinemaVenuesWithShowtimes,
  coverageToAlerts,
  mergeCinemaVenuesWithRegistry,
  sortCinemaVenuesForDisplay,
} from "./atlas-place-catalog.js";

export {
  ATLAS_PHARMACY_PLACES_VT,
  attachPharmacyPlaceIds,
  findUnmatchedDutyPharmacies,
} from "./atlas-pharmacy-catalog.js";

export type {
  AtlasContentDomain,
  AtlasPlaceRegistryEntry,
  AtlasPlaceStatus,
  AtlasPlaceType,
  CoverageGap,
  OperationalAlertDraft,
  OperationalAlertSeverity,
  OperationalAlertType,
  UtilityCoverageReport,
} from "./atlas-registry.js";

export {
  isExperiencePublished,
  type AtlasExperience,
  type ExperiencePriceHint,
  type ExperienceRepeatability,
  type ExperienceType,
} from "./types/experience.js";

export {
  MAP_UI_SCALE,
  MAP_UI_SCALE_DESKTOP,
  MAP_UI_SCALE_DESKTOP_LARGE,
  MAP_UI_SCALE_MOBILE,
  MAP_UI_BREAKPOINT_PX,
  MAP_UI_BREAKPOINT_LARGE_PX,
  ATLAS_UI_SCALE_CONTRACT_VERSION,
  ATLAS_UI_MIN_TOUCH_PX,
  ATLAS_UI_MIN_BODY_FONT_PX,
  applyMapUiScale,
  getMapMarkerIconLayout,
  getMapMarkerWidthPx,
  getMapUiScale,
  isMobileMapViewport,
  isLargeDesktopMapViewport,
  MAP_MARKER_WIDTH_RATIO,
  type MapMarkerIconLayout,
  type MapUiScaleTokens,
} from "./map-ui-scale.js";

export {
  createAtlasMarkerClusterGroupOptions,
  MAP_CLUSTER_DISABLE_AT_ZOOM,
  MAP_CLUSTER_MIN_MARKERS,
  FESTIVAL_MAP_TOOLTIP_PREVIEW_MAX,
  resolveMaxClusterRadius,
} from "./map-cluster-config.js";

export {
  buildAtlasTypographyLockCss,
  injectAtlasTypography,
} from "./atlas-typography-lock.js";

export type { DiscoveryRow, DiscoverySessionMeta } from "./discovery-parse.js";
export {
  countDiscoveryDataRowsInPaste,
  mergeBrokenMarkdownTableLines,
  prepareDiscoveryPasteText,
  stripDiscoveryFootnotes,
  parseMarkdownTables,
  parseDiscoveryText,
  loadDiscoverySession,
  registerDiscoveryBlock,
} from "./discovery-parse.js";

export {
  assessDiscoveryRowQuality,
  type DiscoveryQualityAssessment,
  type DiscoveryQualityTier,
} from "./discovery-quality.js";

export {
  GOLDEN_DEDUPE_PAIRS,
  GOLDEN_EVENT_CASES,
  GOLDEN_GEOCODE_CASES,
  type GoldenDedupePair,
  type GoldenEventCase,
  type GoldenGeocodeCase,
} from "./golden-events.js";

export { discoveryEventExternalId } from "./discovery-external-id.js";

export {
  normalizeDiscoveryDateString,
  parseDiscoveryDateTime,
  sanitizeDiscoveryCell,
} from "./discovery-normalize.js";

export type { TerritoryResolver } from "./territory/resolver.js";
export { viterboTerritoryResolver } from "./territory/viterbo-resolver.js";
export { terniTerritoryResolver } from "./territory/terni-resolver.js";
export { getTerritoryResolver } from "./territory/registry.js";
export {
  resolveTerritoryRootFromEvent,
  geocodeEventForTerritory,
} from "./territory/geocode.js";

export {
  TERNI_PROVINCE_CENTER,
  geocodeEventPlace as geocodeTerniEventPlace,
  listTerniComuni,
} from "./terni-geocode.js";

export {
  VITERBO_PROVINCE_CENTER,
  geocodeComuneViterbo,
  geocodeEventPlace,
  normalizeComuneName,
  inferComuneFromText,
  inferComuneForEvent,
  resolveEventComuneKey,
  resolveComuneKeyFromString,
  getComuneCenterByKey,
  isNearViterboUrbanArea,
  formatComuneLabel,
  distanceKm,
  isPinFarFromComune,
  listViterboComuni,
  isLegacyViterboCenter,
  resolveEventCoordinates,
} from "./viterbo-geocode.js";

export {
  inferEventCategory,
  inferCategoryFromTitle,
  resolveEventCategory,
  getDisplayCategory,
  FOOD_TITLE_KEYWORDS,
  type CategoryInferInput,
} from "./category-infer.js";

export {
  cleanPublishedTitle,
  getEventDisplayTitle,
  getFestivalAppointmentLabel,
  getFestivalPinTitle,
  refineEventTitle,
  splitGluedWords,
} from "./title-format.js";

export type { DuplicateComparableEvent } from "./event-duplicate.js";
export {
  dedupeEventsForMap,
  eventDatesOverlap,
  eventsAreDiscoveryDuplicates,
  eventsAreLikelyDuplicates,
  eventsAreMapDuplicates,
  eventsAreSameCalendarEvent,
  eventsSuppressedByMapDedupe,
  findAllDuplicateClusters,
  findCoordTitleClusters,
  findDuplicateClusters,
  findMapPinClusters,
  manifestationDedupeKey,
  mergeEventClusters,
  titleFingerprint,
  titlesLookSimilar,
} from "./event-duplicate.js";

export {
  DEFAULT_NEAR_RADIUS_PRESET,
  NEAR_RADIUS_OPTIONS,
  NEAR_RADIUS_STORAGE_KEY,
  filterEventsWithinRadiusKm,
  getNearRadiusOption,
  loadNearRadiusPreset,
  renderNearRadiusChips,
  saveNearRadiusPreset,
  type NearRadiusOption,
  type NearRadiusPreset,
} from "./near-radius.js";

export { formatEventSchedule, formatFestivalListDate, isEventOngoing, isFestivalAppointmentPast } from "./event-schedule.js";

export {
  formatEventDateTime,
  formatEventTimeOnly,
  isPlaceholderEventTime,
} from "./event-datetime-display.js";

export { getEventVenueDisplay, getEventComuneDisplayLabel } from "./event-venue-display.js";

export {
  MAP_MARKER_COORD_TRUST_KM,
  resolveMapMarkerCoordinates,
  withMapAlignedCoordinates,
  isDefaultViterboCenterCoords,
  type MapMarkerCoordinateResolution,
} from "./event-map-coordinates.js";

export {
  assessEventLocation,
  withAssessedMapCoordinates,
  type EventLocationAssessment,
  type EventLocationConfidence,
} from "./event-location-confidence.js";

export { isHttpUrl, openHttpUrl } from "./safe-url.js";
export { isFacebookUrl, linkifyPlainText } from "./linkify-text.js";
export {
  extractEventImageFromHtml,
  resolvePageAssetUrl,
} from "./event-page-image.js";

export {
  applyPublicationStorageFields,
  buildMinimalEventDescription,
  extractArticleOutboundUrls,
  extractEventDescriptionFromHtml,
  getPublicEventImageUrl,
  getPublicEventPageUrl,
  isEditorialProseDescription,
  isIntermediaryEventUrl,
  isIntermediaryImageUrl,
  pickOfficialOutboundUrl,
  sanitizeEventForPublicDisplay,
  stripIntermediaryProvenanceText,
  type EventPublicationFields,
} from "./event-canonical.js";

export {
  MIN_FESTIVAL_MAP_GROUP_SIZE,
  festivalGroupAnchorCoords,
  festivalGroupMembership,
  festivalSeriesKey,
  festivalTitleSeriesPrefix,
  findFestivalMapGroups,
  getFestivalGroupForEvent,
  inferFestivalUmbrellaKey,
  type FestivalMapGroup,
} from "./event-festival-group.js";

export {
  getCategoryMeta,
  escapeHtml,
  formatDate,
  getRangeWindow,
  isEventVisibleInRange,
  getEventLifecycle,
  isRegistryInPubblicazione,
  hasValidEventCoords,
  buildMapMarkerPlacements,
  type MapMarkerPlacement,
  normalizeSearchText,
  searchableEventText,
  directionsUrl,
  createEventShareUrl,
  reminderText,
  eventsLookSimilar,
  detectContactType,
  validateSubmissionContact,
  formatSubmissionContactLabel,
  type SubmissionContactChannel,
  formatDisplayTitle,
  generateSubmissionReference,
  buildSubmissionWhatsAppUrl,
  buildOrganizerOpsWhatsAppUrl,
} from "./utils.js";

export {
  createAtlasDraftMarkerIcon,
  createAtlasExperienceMarkerIcon,
  createAtlasMapMarkerIcon,
  ATLAS_MAP_TOOLTIP_CLASS,
  type AtlasMapMarkerIconSpec,
} from "./map-marker.js";

export type { CompareEventRow, CompareMapRegistryReport } from "./compare-map-registry.js";
export {
  compareMapRegistryFromEvents,
  formatCompareReport,
  renderCompareSummaryHtml,
} from "./compare-map-registry.js";
