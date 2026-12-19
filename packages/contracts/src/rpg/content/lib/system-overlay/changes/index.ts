export { walkOverlayChanges } from './walk'
export {
  resolveSystemOverlayChanges,
  resolveSystemOverlayChangeSummary,
  storedOverlayHasPatch,
  type ResolveSystemOverlayChangesInput,
  type ResolveSystemOverlayChangesResult,
} from './resolve'
export {
  accumulateOverlayChangeCount,
  summarizeOverlayChangeEntries,
  summarizeOverlayChanges,
  buildCustomizationSummary,
  hasOverlayReadDiagnostics,
  emptyOverlayChangeCounts,
  unpatchedContentCustomizationSummary,
} from './summarize'
export {
  createCollectingSink,
  createCountingSink,
  entryKeyForPath,
  type OverlayChangeSink,
} from './sinks'
export {
  buildOverlayChangeSetIdentityContext,
  overlayChangeSetIdentityContextSchema,
  overlayCollectionIdentityContextSchema,
  type OverlayChangeSetIdentityContext,
  type OverlayCollectionIdentityContext,
  type OverlayRowIdentitySide,
} from './identity-context'
export {
  contentCustomizationSummarySchema,
  contentCustomizationStateSchema,
  overlayChangeCountsSchema,
  overlayChangeEntrySchema,
  overlayFieldChangeSchema,
  storedPatchPresenceSchema,
  type ContentCustomizationSummary,
  type ContentCustomizationState,
  type OverlayChangeCounts,
  type OverlayChangeEntry,
  type OverlayChangeSet,
  type OverlayFieldChange,
  type OverlayOrderChangeEntry,
  type OverlayRowChangeEntry,
  type OverlayValueChangeEntry,
  type StoredPatchPresence,
  type WalkTouchedOption,
} from './types'
