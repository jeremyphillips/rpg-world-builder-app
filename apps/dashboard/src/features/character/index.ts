export {
  createCharacter,
  deleteCharacter,
  getCharacter,
  getCharacterRoutingContext,
  listCharacters,
  type CreatePcCharacterBody,
  type PcCharacter,
} from './api/character-client'
export {
  buildContextQueryKey,
  fetchBuilderCatalog,
  fetchCharacterCreationRules,
  type BuilderCatalogLists,
} from './api/ruleset-content-client'
export { IdentityNameField } from './components/builder'
export { CharacterListCard } from './components/character-list-card'
export type { CharacterListCardData } from './components/character-list-card.lib'
export { CharacterListRow } from './components/character-list-row'
export type { CharacterListRowProps } from './components/character-list-row'
export {
  buildCharacterListRowPresentation,
  type BuildCharacterListRowPresentationInput,
} from './lib/display/character-list-row.lib'
export { useBuildContext, type BuildContextResult } from './hooks/use-build-context'
export {
  useCampaignBuildFoundation,
  useCampaignCharacterBuildContext,
  useCampaignNpcBuildContext,
  useCampaignPcOnboardingBuildContext,
  type CampaignBuildContextResult,
  type CampaignBuildFoundationResult,
} from './hooks/use-campaign-build-context'
export { campaignSheetUnavailableMessage } from './lib/detail/character-sheet-error-labels'
export { resolveCampaignDetailUnavailable } from './lib/campaign-context/resolve-campaign-detail-unavailable.lib'
export type { CampaignDetailUnavailable } from './lib/campaign-context/resolve-campaign-detail-unavailable.lib'
export {
  campaignBuildContextQueryKey,
  fetchCampaignBuilderCatalog,
} from './api/campaign-content-client'
export { characterQueryKey, useCharacter } from './hooks/use-character'
export {
  characterRoutingContextQueryKey,
  useCharacterRoutingContext,
} from './hooks/use-character-routing-context'
export {
  useCharacterBuilderStorageKey,
  useCharacterBuilderStore,
} from './hooks/use-character-builder-store'
export { charactersQueryKey, useCharacters } from './hooks/use-characters'
export { useCreateCharacter } from './hooks/use-create-character'
export { useDeleteCharacter } from './hooks/use-delete-character'
export {
  CharacterBuilderPageShell,
  CharacterBuilderShell,
  type CharacterBuilderPageShellProps,
  type CharacterBuilderShellProps,
} from './components/builder'
export { CampaignCharacterStatusSummary } from './components/detail/status/campaign-character-status-summary'
export { CampaignParticipatingCharacterStatusEditAction } from './components/detail/status/campaign-participating-character-status-edit-action'
export {
  toCampaignParticipatingCharacterStatusPatch,
  toCampaignParticipatingCharacterStatusEditorValues,
} from './lib/campaign-participating-character-status.lib'
export { CharacterDetailContent } from './components/detail/character-detail-content'
export type { CharacterDetailAbilityScoreEditor } from './components/detail/sheet/character-detail-abilities-row'
export { CharacterDetailRouteMedia } from './components/detail/sheet/character-detail-route-media'
export { CharacterIdentityConnectionsSupplement } from './components/detail/memberships/character-identity-connections-supplement'
export { CharacterSheetDetailShell } from './components/detail/character-sheet-detail-shell'
export { NpcAuthoringGate } from './npc/components/npc-authoring-gate'
export {
  compareName,
  scoreAndFilterPickerItems,
} from './components/picker/sort/catalog-picker-sort.lib'
export { EQUIPMENT_ACQUISITION_COMMIT_SUCCESS_MS } from './components/equipment/acquisition/use-equipment-acquisition-commit-confirmation'
export {
  characterOrganizationReferencesQueryKey,
  useCharacterOrganizationReferences,
} from './hooks/use-character-organization-references'
export { EditOrganizationMembershipDrawer } from './components/connections/edit-organization-membership-drawer'
export {
  CHARACTER_SHEET_EDIT_MEMBERSHIP_COPY,
  formatRemoveMembershipHeadline,
  type EditOrganizationMembershipDrawerCopy,
  type EditOrganizationMembershipOrganization,
} from './components/connections/edit-organization-membership-drawer.types'
export { OrganizationMembershipTitleField } from './components/connections/organization-membership-title-field'
export {
  buildOrganizationMembershipTitleRadioOptions,
  membershipRadioValueFromMembershipTitleId,
  membershipTitleIdFromRadioValue,
} from './lib/organization-membership/organization-membership-title.lib'
export {
  createCharacterRelationship,
  createCharacterRelationshipIdempotencyKey,
  deleteCharacterRelationship,
  listCharacterRelationships,
  replaceCharacterRelationship,
  updateCharacterRelationship,
} from './api/character-relationship-client'
export {
  characterRelationshipsQueryKey,
  useCharacterRelationships,
} from './hooks/use-character-relationships'
export { useCharacterRelationshipMutations } from './hooks/use-character-relationship-mutations'
export {
  invalidateCharacterRelationshipQueries,
  type CharacterRelationshipInvalidationTarget,
  type CharacterRelationshipSubjectKind,
} from './lib/invalidate-character-relationship-queries'
export {
  characterLocationReferencesQueryKey,
  useCharacterLocationReferences,
} from './hooks/use-character-location-references'
export { useCreateNpc } from './npc/hooks/use-create-npc'
export { useNpcs, npcsQueryKey } from './npc/hooks/use-npcs'
export { fetchCampaignNpcs, invalidateCampaignNpcQueries } from './npc/lib/fetch-campaign-npcs.lib'
export {
  mapContentCreateContextToQuickNpcCreateContext,
  QUICK_NPC_CREATE_SUBMIT_LABEL,
  type QuickNpcCreateFormOrganization,
  type QuickNpcCreateContext,
} from './npc/lib/quick-npc/quick-npc-create-context'
export { QuickNpcCreateModal } from './npc/components/quick-npc/quick-npc-create-modal'
export {
  QuickNpcAuthoringForm,
  type QuickNpcAuthoringFormProps,
} from './npc/components/quick-npc/quick-npc-authoring-form'
export {
  type QuickNpcAuthoringValues,
  type QuickNpcSetupValues,
} from './npc/lib/quick-npc/quick-npc-form-fields'
export { buildQuickNpcClassRadioCardPresentation } from './npc/lib/quick-npc/quick-npc-class-option-groups.lib'
export { resolveQuickNpcClassOptionGroups } from './npc/lib/quick-npc/quick-npc-class-option-groups.lib'
export { buildQuickNpcSpeciesRadioCardPresentation } from './npc/lib/quick-npc/quick-npc-species-option-groups.lib'
export {
  CharacterDetailSheet,
  type CharacterDetailSheetProps,
} from './components/detail/character-detail-sheet'
export {
  CharacterDetailPreviewModal,
  type CharacterDetailPreviewModalProps,
} from './components/detail/character-detail-preview-modal'
export {
  buildCharacterDetailViewModel,
  toCharacterDetailSource,
  projectCharacterDraftDetailSource,
  projectCharacterBuilderDraftDetailPreview,
  type CharacterDetailSource,
  type CharacterDetailProjectionCompleteness,
  type CharacterDisplayInput,
  buildCharacterCardViewModel,
  buildCharacterEntitySummaryVmFromCatalog,
  buildCharacterEntitySummaryVmFromTransport,
  buildCharacterEntitySummarySearchText,
  formatCharacterInlineSummary,
  formatCharacterMixedClassification,
  buildCharacterEntityContextPresentation,
  buildCharacterEntityCardModel,
  type BuildCharacterEntityCardModelOptions,
  resolveCharacterControllerDisplay,
  normalizePartyController,
  normalizeListController,
  UNAVAILABLE_ORGANIZATION_LABEL,
  UNAVAILABLE_LOCATION_LABEL,
  type CharacterDetailViewModel,
  type CharacterCardViewModel,
  type CharacterEntitySummaryVm,
  type DashboardCharacterSummaryOptions,
} from './lib/display/character-display'
export {
  buildCharacterPickerOptionEntitySummary,
  buildCharacterPickerOptionSearchText,
  type CharacterPickerOption,
} from './lib/picker/character-picker-option.lib'
export { CHARACTER_PICKER_SEARCH_PLACEHOLDER } from './components/connections/picker/character-picker-drawer.types'
export { CHARACTER_CONTROLLER_DISPLAY } from './lib/display/character-display-labels'
export {
  createCharacterClassFilterLabelResolver,
  formatContentReferenceLabel,
} from './lib/display/format-content-reference-label'
export {
  EquipmentPickerDrawer,
  type EquipmentPickerDrawerProps,
} from './components/equipment/picker/drawer/equipment-picker-drawer'
export { buildEquipmentLoadoutRowViewModel } from './components/equipment/picker/equipment-picker-action.lib'
export { enrichEquipmentPickerItemsWithSearchDocument } from './lib/equipment/equipment-picker-search.lib'
export { EquipmentQuantityStepper } from './components/equipment/equipment-quantity-stepper'
export {
  hasCatalogPickerNarrowingCriteria,
  hasCatalogPickerResetViewCriteria,
  resolveCatalogPickerResultSummary,
} from './components/picker/catalog-picker-filter-state.lib'
export { CatalogToolbarResetSlot } from './components/picker/catalog-toolbar-reset-action'
export {
  makePcCharacter,
  makeCampaignNpcListItem,
  makeCampaignNpcDetail,
} from './lib/fixtures/character-fixtures'
export {
  populatedBuilderCatalog,
  createStandaloneBuilderContextFixture,
  createPopulatedStandaloneBuilderContextFixture,
  createStandaloneBuilderCatalogIndexFixture,
  standaloneEquipmentReferenceScope,
  createCampaignNpcBuilderContextFixture,
  createCampaignPcBuilderContextFixture,
} from './lib/fixtures/character-builder-fixtures'
export { isNonEmptyCharacterBuilderDraft } from './lib/draft/is-non-empty-character-builder-draft'
export {
  createCharacterBuilderStore,
  getCharacterBuilderStore,
  resetCharacterBuilderStoreCache,
  type CharacterBuilderStoreHookState,
  type CharacterBuilderStoreState,
} from './store/character-builder-store'
export type { CharacterBuilderHostProps, EquipmentStepProps } from './components/builder'
export type {
  CharacterBuilderDraftSubmitInput,
  CharacterBuilderSubmitInput,
} from './lib/builder/character-builder-finalize.lib'
export { isCharacterBuilderDraftSubmitInput } from './lib/builder/character-builder-finalize.lib'
