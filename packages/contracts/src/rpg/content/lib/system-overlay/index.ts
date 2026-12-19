export {
  overlayAtomic,
  overlayIdentityArray,
  overlayValueArray,
  readOverlaySchemaMeta,
  type OverlayCollectionMeta,
  type OverlayIdentityMeta,
  type OverlaySchemaMeta,
  type OverlayValueListMeta,
} from './annotate'
export {
  compileOverlayPolicy,
  requireCompiledOverlayPolicy,
  type CompiledOverlayPolicy,
} from './compile-policy'
export { overlayIdSchema, UNSAFE_OVERLAY_IDS } from './ids'
export {
  parseSystemOverlayIntent,
  systemOverlayIntentSchema,
  type CollectionDelta,
  type ObjectDelta,
  type SeedFieldDelta,
  type SeedRowReplace,
} from './intent'
export { overlayPathOverrides } from './path-overrides'
export {
  assertIntentCollectionMatchesPolicy,
  assertStoredCollectionMatchesPolicy,
  restoreCollectionPaths,
  type OverlayPolicyPath,
} from './policy-consumers'
export {
  compileSystemOverlayParticipants,
  systemOverlayParticipants,
  type CompiledParticipantPolicy,
  type SystemOverlayParticipantId,
} from './participants'
export { buildSystemOverlayIntent, type BuildSystemOverlayIntentInput } from './build-intent'
export { buildSeedRowIdsByPath } from './seed-row-ids-by-path'
export { buildPersistedIdentityRowIdsByPath } from './persisted-identity-row-ids-by-path'
export { overlayPathToFormFieldPath } from './overlay-form-path'
export { overlayPolicyForParticipant } from './participant-policies'
export {
  EXPECTED_OVERLAY_VERSION_FIELD,
  SYSTEM_OVERLAY_INTENT_FIELD,
  mergeSystemOverlayUpdateEnvelope,
  systemOverlayUpdateEnvelopeSchema,
  type SystemOverlayUpdateEnvelope,
} from './system-overlay-update'
export {
  contentOverlayResetAvailabilitySchema,
  contentOverlayResetRequestSchema,
  contentOverlayResetResultSchema,
  type ContentOverlayResetAvailability,
  type ContentOverlayResetRequest,
  type ContentOverlayResetResult,
} from './overlay-reset-contracts'
export { resolveOverlayResetCandidateIds } from './overlay-reset-candidates'
export {
  decodeOverlayVersion,
  encodeOverlayVersion,
  encodeOverlayVersionFromPatchDocument,
  isReadablePatchRevision,
  overlayVersionPredicate,
  overlayVersionsEqual,
  patchDocumentMissingGeneration,
  readPatchRevisionVariant,
  OVERLAY_VERSION_UNREADABLE_REVISION,
  type DecodedOverlayVersion,
  type OverlayVersionMongoPredicate,
  type OverlayVersionUnreadableRevision,
} from './overlay-version'
export { type OverlayPolicyNode, type OverlayPresence, type OverlayUnionBranch } from './policy'
export {
  overlayDeleteEntryIdRows,
  overlayDeleteIdRows,
  overlayImmaterialIdRows,
  overlayOrderedList,
  overlayRestoreIdRows,
  overlaySlugList,
} from './overlay-presets'
export { collectSchemaCollections, describeOverlaySchema, type SchemaFact } from './schema-tree'
export { contentStoredOverlayPatchSchema, type ContentStoredOverlayPatch } from './patch-document'
export {
  normalizeStoredOverlayWireInput,
  parseStoredOverlay,
  pruneStoredOverlayForWire,
  stripOverlayNullLeaves,
  storedOverlaySchema,
  type HomebrewAddition,
  type LegacyHold,
  type StoredSeedOverride,
  type StoredCollection,
  type StoredIdentityCollection,
  type StoredOverlay,
} from './stored'
export {
  applyStoredOverlay,
  type ApplyStoredOverlayResult,
  type ApplyStoredOverlaySuccess,
} from './apply'
export {
  reconcileOverlayUpdate,
  type ReconcileOverlayUpdateResult,
  type ReconcileOverlayUpdateSuccess,
} from './reconcile'
export {
  parseStoredOverlayInput,
  emptyStoredOverlay,
  type ParsedStoredOverlayInput,
} from './legacy'
export {
  catalogOverlayListFailureMessage,
  catalogOverlayListFailureSchema,
  overlayApplyFailureToListCode,
  overlayFailureToListEntry,
  CATALOG_OVERLAY_LIST_FAILURE_CODES,
  catalogOverlayListFailureCodeSchema,
  type CatalogOverlayListFailure,
  type CatalogOverlayListFailureCode,
  type CatalogOverlayListFailureSeedRow,
} from './catalog-overlay-list-failures'
export {
  SUBCLASS_PARENT_OVERLAY_UNRESOLVED_ISSUE_CODE,
  SUBCLASS_TARGET_OVERLAY_UNRESOLVED_ISSUE_CODE,
} from './subclass-overlay-parent'
export {
  CONTENT_CUSTOMIZATION_FILTER_DEFAULT,
  CONTENT_CUSTOMIZATION_FILTER_ENTRIES,
  CONTENT_CUSTOMIZATION_FILTER_OPTIONS,
  CONTENT_CUSTOMIZATION_FILTER_TERM,
  CONTENT_CUSTOMIZATION_FILTER_VALUES,
  isContentCustomizationFilterValue,
  matchesContentCustomizationFilter,
  type ContentCustomizationFilterableRow,
  type ContentCustomizationFilterValue,
} from './content-customization-filter'
export {
  buildCustomizationSummary,
  contentCustomizationSummarySchema,
  contentCustomizationStateSchema,
  createCollectingSink,
  createCountingSink,
  emptyOverlayChangeCounts,
  unpatchedContentCustomizationSummary,
  entryKeyForPath,
  hasOverlayReadDiagnostics,
  overlayChangeCountsSchema,
  overlayChangeEntrySchema,
  overlayFieldChangeSchema,
  resolveSystemOverlayChangeSummary,
  resolveSystemOverlayChanges,
  storedOverlayHasPatch,
  storedPatchPresenceSchema,
  accumulateOverlayChangeCount,
  summarizeOverlayChangeEntries,
  summarizeOverlayChanges,
  walkOverlayChanges,
  buildOverlayChangeSetIdentityContext,
  overlayChangeSetIdentityContextSchema,
  type OverlayChangeSetIdentityContext,
  type ContentCustomizationState,
  type ContentCustomizationSummary,
  type OverlayChangeCounts,
  type OverlayChangeEntry,
  type OverlayChangeSet,
  type OverlayChangeSink,
  type OverlayFieldChange,
  type OverlayOrderChangeEntry,
  type OverlayRowChangeEntry,
  type OverlayValueChangeEntry,
  type ResolveSystemOverlayChangesInput,
  type ResolveSystemOverlayChangesResult,
  type StoredPatchPresence,
  type WalkTouchedOption,
} from './changes'
export { overlayTouchesField } from './resolve-core'
export {
  overlayReadDiagnosticsSchema,
  type OverlayApplyFailure,
  type OverlayReconcileFailure,
  type OverlayReadDiagnostics,
  type OverlayUnsupportedRetentionFailure,
  type OverlayUnsupportedVersionFailure,
  type OverlayValidationFailure,
  type OverlayInvalidOrderFailure,
  type OverlayGenerationMissingFailure,
} from './overlay-failures'
