// Public surface of the `@rpg/ui/form` subpath: the schema-driven, RHF-aware
// form layer — the `<Form>` renderer plus the config types + pure helpers.

export { Form, type FormProps } from './shells/form.client'
export { useMountCapturedSchemaFormDefaults } from './shells/schema-form-rhf-setup.client'
export { FormValueSyncEffects } from './chrome/form-value-sync-effects.client'
export {
  useSchemaFormSubmit,
  type SchemaFormSubmitHandler,
  type SchemaFormRequestSubmit,
} from './shells/schema-form-shell.client'
export {
  FormItems,
  type FormItemsProps,
  SlotFieldRenderer,
  type SlotFieldRendererProps,
} from './containers/form-items.client'
export {
  AnatomyFieldRowCluster,
  type AnatomyFieldRowClusterProps,
} from './presentation/anatomy-field-row-cluster.client'
export { FormFieldStack, type FormFieldStackProps } from './containers/form-field-stack.client'
export {
  FieldNode,
  FieldSeparatorWrapper,
  buildFieldControlId,
  type FieldSeparatorWrapperProps,
} from './containers/form-conditional.client'
export {
  FormSectionProvider,
  FormRhythmStack,
  FormSectionContext,
  buildFormSectionChildContext,
  useFormSectionContext,
  useFieldControlSize,
  useFieldPresentationSize,
  useSchemaFieldSizing,
  useFormSectionRhythm,
  type FormSectionContextOverrides,
  type FormSectionContextValue,
  type FormRhythmStackProps,
  type FormSectionProviderProps,
} from './context/form-section.context'
export {
  DEFAULT_ARRAY_SECTION_DENSITY,
  DEFAULT_FORM_DENSITY,
  resolveFormDensity,
  resolveSectionDensity,
  type FormDensity,
} from './form-density'
export { resolveFieldControlSize } from './resolve-field-control-size.lib'
export {
  useFieldControlProps,
  type FieldControlA11yProps,
} from './hooks/use-field-control-props.client'
export {
  ArrayItemPresentationContext,
  resolveErrorPlacement,
  useFieldErrorPresentation,
  resolvePresentedFieldValidation,
  type FieldValidationPresentationState,
  type ArrayItemPresentationContextValue,
  type ErrorPlacement,
} from './context/array-item-presentation.context'
export {
  ArrayFieldContext,
  useArrayFieldContext,
  applyArrayFilterSelectOptions,
  type ArrayFieldContextValue,
  type FilterSelectOptionsContext,
} from './context/array-field.context'
export {
  FormUiContext,
  FormUiProvider,
  useFormUiContext,
  type FormUiContextValue,
  type FormValidationPresentation,
  type ValidateSilently,
  type ValidationSessionExpandKey,
} from './context/form-ui.context'
export {
  TabbedForm,
  collectTabbedFormResolverItems,
  TABBED_FORM_SECTIONS_ARIA_LABEL,
  type TabbedFormProps,
  type TabbedFormTab,
} from './shells/tabbed-form.client'
export { useTabbedFormChrome } from './shells/tabbed-form-chrome.context'
export { useTabbedFormTabValidationState } from './hooks/use-tabbed-form-tab-validation-state.client'
export { FormSaveFooter, type FormSaveFooterProps } from './chrome/form-save-footer'
export { FormFooterActions, type FormFooterActionsProps } from './chrome/form-footer-actions'
export {
  FormActionsBar,
  type FormActionsBarPlacement,
  type FormActionsBarProps,
} from './chrome/form-actions-bar'
export {
  FormShellFooterScope,
  FormShellFooterSlot,
  FormShellFooterContent,
  FormShellFooterPublisher,
  useFormShellFooterModel,
  useFormShellFooterFormId,
  useFormShellFooterRequestSubmit,
  type FormShellExternalFooterContent,
  type FormShellFooterModel,
  type FormShellFooterContentProps,
  type FormShellFooterPublisherProps,
} from './chrome/form-shell-footer.context'
export {
  FormShellSubmitButton,
  type FormShellSubmitButtonProps,
} from './chrome/form-shell-submit-button'
export {
  formActionsBarActionsRowClasses,
  formActionsBarLeadingGroupClasses,
  formActionsBarPrimaryGroupClasses,
  formStickyScrollShellWithDockedFooterClasses,
  formStickyScrollBodyClipClasses,
  formStickyScrollBodyScrollViewportClasses,
  formStickyScrollBodyScrollerClasses,
  formStickyScrollBodyUnboundedClasses,
} from './chrome/form-chrome.variants'
export {
  FormScrollBodyTopInset,
  FormViewportScrollTopInset,
} from './chrome/form-viewport-scroll-top-inset.client'
export {
  FormStickyScrollBody,
  type FormStickyScrollBodyProps,
} from './chrome/form-sticky-scroll-body.client'
export { WizardStepForm, type WizardStepFormProps } from './shells/wizard-step-form.client'
export {
  FORM_COLUMNS_WIDTH_EQUAL,
  FORM_COLUMNS_WIDTH_PRIMARY_DETAIL,
} from './containers/form-columns.variants'

export {
  flattenFields,
  fieldDefaultValue,
  buildDefaultValues,
  buildItemDefaultValues,
  DEFAULT_FORM_COLUMNS_COLLAPSE_ORDER,
  columnsNeedBreakpointReorder,
  resolveColumnsCollapseSequence,
  editableGridDependsOn,
  isContainer,
  toOptions,
  combineFieldVisibility,
  combineFieldVisibilityAll,
  areVisibilityDependenciesKnown,
  resolveDependentsVisibility,
  resolveFieldHint,
  normalizeFieldHint,
  resolveFieldHintPosition,
  resolveFieldHintPresentation,
  collectFieldDynamicDependsOn,
  prefixFieldConfig,
  resolveFieldConfigPrimaryName,
  resolveFieldConfigBoundNames,
  resolveRowFieldAlign,
  resolveRowFieldGap,
  rowFieldReservesDerivedMeta,
  applyOptionAvailabilityToFieldOptions,
  applyOptionAvailabilityToSelectOptions,
  flattenSelectFieldOptions,
  filterSelectFieldOptionList,
  resolveSelectFieldConfigOptions,
  resolveSelectFieldFlatOptions,
  resolveSelectFieldDisplayLabel,
  isSelectFieldReadOnly,
  type FieldReadOnlyContext,
  type FieldPresentationConfig,
  type FieldType,
  type FieldOption,
  type FieldOptionWeaponPossessionRecommendation,
  type FieldOptionGroup,
  type SelectOptionTrailing,
  type SelectFieldOptionListItem,
  isFieldOptionGroup,
  type FieldVisibility,
  type FieldOptionAvailability,
  type FieldDynamicHint,
  type FieldDynamicSelectOptions,
  type FieldDynamicComboboxOptions,
  type FieldDynamicSuggestions,
  type FieldDerivedMeta,
  type FieldDerivedMetaConfig,
  type FieldDerivedMetaRow,
  type FormValueSync,
  type FormValueSyncApplyResult,
  resolveFormValueSyncApplyResult,
  type FieldAssignOnValueChange,
  type TrailingFieldActionConfig,
  type FieldLabelActionConfig,
  type TextFieldConfig,
  type TextSuggestionsFieldConfig,
  type NumberFieldConfig,
  type TextareaFieldConfig,
  type ConfirmBeforeClearConfig,
  type OptionalDisclosureConfig,
  type OptionalDisclosureSourcePreview,
  type OptionalDisclosureIntent,
  type OptionalDisclosureFieldKind,
  OPTIONAL_DISCLOSURE_FIELD_KINDS,
  type SelectFieldConfig,
  type RadioFieldConfig,
  type SegmentedControlFieldConfig,
  type FieldInteractivity,
  type CheckboxFieldConfig,
  type BooleanFieldConfig,
  type SwitchFieldConfig,
  type JsonFieldConfig,
  type RichTextFieldConfig,
  type FileFieldConfig,
  type FileFieldRemotePreview,
  type FileFieldPropsMap,
  type ChipsFieldConfig,
  type ChooseFromChipsFieldConfig,
  type InlineChooseCountFieldConfig,
  type InlineSentenceFieldConfig,
  type JoinedPairFieldConfig,
  type InlineSentenceSegment,
  type ActiveDimensionFilters,
  type ComboboxFieldConfig,
  type ComboboxFilterDimensionConfig,
  type FieldDynamicComboboxFilterSelects,
  type FieldDynamicRecommendation,
  type FieldRecommendationResolveContext,
  type FilterDimensionValue,
  type ComboboxRenderSelectedItem,
  type EditableGridColumnConfig,
  type EditableGridFieldConfig,
  type DiceFormulaFieldConfig,
  type RollValueFieldConfig,
  type InputSelectFieldConfig,
  type InputUnitFieldConfig,
  type FieldConfig,
  type RowConfig,
  type FieldRowDivider,
  type RowSpacing,
  type RowFieldItem,
  type GroupConfig,
  type GroupFieldItem,
  type ColumnsConfig,
  type FormColumnsColumn,
  type FormColumnsCollapseIndex,
  type FormColumnsCollapseOrder,
  type FormColumnsWidths,
  type FieldGroupChrome,
  type FieldGroupDisclosure,
  type FieldGroupSummary,
  type FieldGroupSummaryDisclosure,
  type FieldGroupDialogDisclosure,
  type ChromeConfig,
  type ChromeVariant,
  type ContentTone,
  type SemanticTone,
  type SurfaceConfig,
  type SurfaceElevation,
  type SupportedSemanticChrome,
  type VisualEmphasis,
  type FieldChrome,
  type FieldHintConfig,
  type FormHeading,
  type FormHeadingTier,
  type FieldLabelVisibility,
  type FormNavigationAnchor,
  type DependentChrome,
  DEFAULT_DEPENDENT_CHROME,
  type DependentConfig,
  type DependentDependentsConfig,
  type ArrayAddActionConfig,
  type ArrayAddMenuConfig,
  type ArrayAddMenuPresentationMap,
  type ArrayRelationshipAddAction,
  type ArrayItemConfig,
  type ArrayRowVariantTopology,
  type ArrayItemHeaderVisibility,
  type ArrayFilterSelectConfig,
  type ArrayFilterSelectFn,
  type ArrayCanAppendResult,
  type ArrayConfig,
  type ArrayItemHeaderConfig,
  type ArrayItemReorder,
  type ArrayAddActionLayout,
  type ArrayItemVariant,
  type SlotConfig,
  type SlotComposition,
  type SlotRenderContext,
  type SlotInlineRenderConfig,
  type ControlSlotConfig,
  type ControlSlotHeading,
  type ControlSlotHeadingHint,
  type ControlSlotStaticHint,
  type GroupSlotConfig,
  type GroupSlotHeading,
  type ContentSlotConfig,
  type EffectSlotConfig,
  type DisplayConfig,
  type FormDisplayBlock,
  type FormDisplayFeatureTableRowBlock,
  type FormDisplayTextRole,
  type FormDisplayRulesContent,
  type FormDisplayResolve,
  type FormItem,
  type FormIssue,
  type FormIssueSeverity,
  type ArrayPatternConfig,
  type ArrayErrorFocusContext,
} from './field-config'
export {
  resolveChromeAccentClasses,
  resolveChromeClasses,
  resolveChromeShellClasses,
  isSupportedSemanticChrome,
} from '../components/chrome/chrome.variants'
export {
  defineArrayField,
  defineComboboxField,
  defineColumnsField,
  defineDiceFormulaField,
  defineForm,
  defineFormItems,
  defineGroupField,
  defineInlineSentenceField,
  defineSelectField,
  defineDependentField,
} from './form-authoring'
export { isRowSlotItem } from './field-config'
export {
  decorateFieldOptionsWithComboboxAnnotations,
  projectChoiceRecommendation,
  type ChoiceRecommendationProjection,
  type ChoiceRecommendationActionBuilder,
} from './recommendations/project-choice-recommendation.lib'
export { toComboboxFieldOptions } from './renderers/fields/combobox/combobox-field-form.lib'
export type { FieldChoiceRecommendation } from './recommendations/choice-recommendation.types'
export type { FieldDynamicChoiceRecommendation } from './recommendations/field-dynamic-choice-recommendation.types'
export {
  collectDisplayDependsOn,
  displayContentIsEmpty,
  normalizeDisplayBlocks,
  resolveDisplayBlocks,
} from './display/form-display-content.lib'
export {
  assertNavigationIdsMatchDomIds,
  collectFormNavigationAnchors,
  type CollectedNavigationAnchor,
} from './form-navigation.lib'
export { FIELD_WIDTHS, type FieldWidth } from '../components/field/anatomy/field-control.variants'
export {
  CANVAS_SURFACE,
  DEFAULT_ARRAY_ITEM_SURFACE,
  DEFAULT_DEPENDENT_SURFACE,
  DEFAULT_PANEL_SURFACE,
  SEMANTIC_SURFACE_TONES,
  type SemanticSurfaceTone,
  resolveSurfaceClasses,
} from '../components/field/anatomy/field-dependent.variants'
export {
  DICE_FORMULA_TAIL_OPERATORS,
  DICE_FORMULA_OPERATORS,
  resolveDiceFormulaValue,
  type DiceFormulaTailOperator,
  type DiceFormulaValue,
} from '../components/field/dice-formula-field/dice-formula-field.lib'
export type { FieldSize } from '../components/field/anatomy/field.client'
export {
  readArrayItemRows,
  resolveArrayRowFields,
  type ArrayResolveFieldsFn,
} from './config/array/array-resolve-fields.lib'
export { collectRowVariantTopologyFields } from './config/array/array-row-variant-topology.lib'
export {
  compileFormOwnership,
  type CompiledFormOwnership,
} from './ownership/compile-form-ownership.lib'
export {
  makeFieldErrorMap,
  safeParseWithFieldErrors,
  UNLABELED_FIELD_LABEL,
  UNLABELED_ITEM_LABEL,
  type RawZodIssueLike,
} from './config/field-error-map'
export { prefixFormItems } from './config/prefix-form-items.lib'
export {
  makeResolver,
  createValidateSilently,
  type SilentValidationResult,
} from './config/form-resolver'
export {
  evaluateFormSchema,
  evaluateRoutedFormSchema,
  runFormAction,
  FORM_ACTION_SUPERSEDED_STAGE_ID,
  projectIssuesToFieldErrors,
  projectInvalidEvaluationToForm,
  FORM_RHF_INTEGRATION_STRATEGY,
  FORM_OWNERSHIP_COMPILE_BUDGET_MS,
  FORM_VALIDATION_PILOT_REVEAL_BUDGET_MS,
  FORM_VALIDATION_PRODUCER_SLOT_ORDER,
  collectCurrentFormValidationProducerIssues,
  collectFormValidationSessionIssues,
  createEmptyFormValidationProducerSession,
  dedupeFormIssues,
  isFormValidationProducerSlotStale,
  projectFormValidationProducerIssues,
  readFormValidationProducerSlotIssues,
  replaceFormValidationProducerSlot,
  FormValidationProducerProvider,
  FormValidationInteractiveProducerBridge,
  useFormValidationProducerContext,
  type FormValidationProducerContextValue,
  type EvaluateFormSchemaOptions,
  type EvaluateRoutedFormSchemaResult,
  type FormActionStage,
  type FormActionStageResult,
  type FormRhfIntegrationStrategy,
  type FormSchemaEvaluationResult,
  type FormValidationProducerSession,
  type FormValidationProducerSlot,
  type FormValidationProducerSlotState,
  type FormActionAttempt,
  type RunFormActionOptions,
  type RunFormActionResult,
} from './lifecycle'
export { resolveDependsOnWatchName } from './config/form-depends-on.lib'
export {
  deriveArrayScopePrefix,
  resolveArrayAcquisitionPath,
} from './config/array/array-acquisition-path.lib'
export { disableOptionsUsedInSiblingRows } from './config/array-unique-select.lib'
export {
  optionalDisclosureLeafActions,
  optionalDisclosureShellProps,
  resolveOptionalDisclosureActions,
  resolveOptionalDisclosureSubject,
  type OptionalDisclosureActionVerb,
  type ResolvedOptionalDisclosureActions,
} from './config/optional-disclosure-actions.lib'
export { cancelPendingInvalidSubmitFocus } from './config/invalid-submit-focus-generation.lib'
export { navigateInvalidSubmit } from './config/navigate-invalid-submit.client'
export { waitForInvalidSubmitTarget } from './config/wait-for-invalid-submit-target.lib'
export { navigateTabbedFormInvalidSubmit } from './shells/navigate-tabbed-form-invalid-submit.client'
export { performInvalidSubmitFocus } from './config/navigate-invalid-submit-focus.lib'
export {
  flattenFormIssues,
  formIssueFromEncodedMessage,
  formIssuesFromZodIssues,
  classifyFormIssue,
  classifyFormIssues,
  groupIssuesForItemPrefix,
  filterIssuesForItemPrefix,
  sortFormIssues,
  countInvalidArrayItems,
  indexArrayItemIssues,
  collectArraySections,
  resolveSectionFieldOrder,
  resolveArrayItemFieldOrder,
  resolveIssueFocusControlId,
  resolveIssueFocusFieldName,
  resolveFieldErrorMessage,
  resolveFirstFieldErrorMessage,
  resolveNestedFieldErrorMessage,
  buildValidationSessionExpandKey,
  resolveInvalidSubmitNavigation,
  resolveInvalidSubmitNavigationFromIssues,
  prepareFormIssues,
  routeFormIssues,
  mergePresentationIssues,
  supplementPublishInvalidIssues,
  resolveTabValidationState,
  collectTabPathPrefixes,
  pathOwnsIssue,
  type ArrayItemIssueGroup,
  type ArraySectionMeta,
  type TabValidationState,
  type TabValidationTab,
} from './errors'
export {
  useFormValidationPresentation,
  useArrayItemIssues,
} from './hooks/use-form-validation-presentation.client'
export { useFieldIssue, type FieldIssuePresentation } from './hooks/use-field-issue.client'
export { useFormValidationSessionProjection } from './hooks/use-form-validation-session-projection.client'
export { useSlotIssues, type SlotIssuePresentation } from './context/slot-issue.context'
export {
  flattenPatchToLeafSetValues,
  VALUE_SYNC_SET_VALUE_OPTIONS,
} from './chrome/form-value-sync-patch.lib'
export {
  useSilentFormValidity,
  type UseSilentFormValidityOptions,
  type UseSilentFormValidityResult,
} from './hooks/use-silent-form-validity.client'
export {
  useSubmitHandler,
  type FormSubmitHandler,
  type MapFormError,
  type UseSubmitHandlerOptions,
  type UseSubmitHandlerResult,
} from './hooks/use-submit-handler.client'
export {
  joinArrayItemSummaryParts,
  type ResolvedArrayItemHeader,
} from './config/array/array-item-config.lib'
export type { ArrayItemShellRenderProps } from './config/array/array-item-shell-render.types'
export {
  buildItemKeysByFieldId,
  collapsedIdsFromSnapshot,
  createArrayItemCollapseSnapshot,
  isArrayItemCollapsed,
  pruneArrayItemCollapseOverrides,
  resolveArrayItemCollapseKey,
  serializeArrayItemCollapseOverrides,
  toggleArrayItemCollapseOverride,
  type ArrayItemCollapseOverride,
  type ArrayItemCollapseSnapshot,
} from './config/array/array-item-collapse.lib'
export {
  buildArrayItemCollapseStorageKey,
  readArrayItemCollapseOverrides,
  writeArrayItemCollapseOverrides,
  type ArrayItemCollapseStoredValue,
} from './config/array/array-item-collapse-storage.lib'
export {
  getArrayFieldMutators,
  registerArrayFieldMutators,
  type ArrayFieldMutators,
} from './context/array-field-mutators.registry'
export {
  collectRelationshipArrayBindings,
  type RelationshipArrayBinding,
} from './config/array/collect-relationship-array-bindings'
export {
  RelationshipArrayControllerProvider,
  useRelationshipArrayController,
  type RelationshipArrayController,
  type RelationshipArrayControllerProviderProps,
} from './context/relationship-array-controller.context'
export {
  ArrayAddActionInterceptProvider,
  useArrayAddActionIntercept,
  type ArrayAddActionInterceptHandler,
  type ArrayAddActionInterceptProviderProps,
  type ArrayAddActionInterceptRegistry,
} from './context/array-add-action-intercept.context'
export { useArrayItemCollapseState } from './hooks/use-array-item-collapse-state.client'
export {
  ArrayItemActionsRail,
  ArrayItemRemoveButton,
  ArrayItemShell,
  type ArrayItemActionsRailProps,
  type ArrayItemRemoveButtonProps,
  type ArrayItemShellProps,
} from './renderers/array/item/array-item-shell.client'
export {
  ArrayItemLeadingChromeColumn,
  type ArrayItemLeadingChromeColumnProps,
} from './renderers/array/item/array-item-leading-chrome-column.client'
export {
  ArrayItemInlineRow,
  type ArrayItemInlineRowProps,
} from './renderers/array/item/array-item-inline-row.client'
export {
  ArrayItemAnatomyGrid,
  type ArrayItemAnatomyGridProps,
} from './renderers/array/item/anatomy/array-item-anatomy-grid.client'
export {
  ArrayItemRowShell,
  type ArrayItemRowShellProps,
} from './renderers/array/item/array-item-row-shell.client'
export {
  useArrayItemRowState,
  type UseArrayItemRowStateArgs,
} from './renderers/array/item/use-array-item-row-state.client'
export {
  ArrayItemIssueSummary,
  type ArrayItemIssueSummaryProps,
} from './renderers/array/item/issues/array-item-issue.client'
export { buildFieldRendererIds } from './renderers/field-renderer-config.lib'
export {
  RelationshipFieldProvider,
  resolveRelationshipFieldAdapter,
  useRelationshipFieldContext,
  type RelationshipFieldAdapter,
  type RelationshipFieldPickerProps,
  type RelationshipFieldProviderProps,
  type RelationshipFieldRegistry,
} from './context/relationship-field.context'
export {
  FormSectionHeader,
  type FormSectionHeaderProps,
} from './presentation/form-section-header.client'
export {
  resolveEffectiveFormHeaderScale,
  resolveEffectiveFormHeaderScaleFromLegendSize,
  resolveFormHeaderStackTypography,
} from './presentation/form-header-stack-typography.lib'
export {
  resolveFormSectionHeaderPresentation,
  type ResolveFormSectionHeaderPresentationInput,
} from './presentation/resolve-form-section-header-presentation.lib'
export {
  fieldArrayItemListClasses,
  type FieldGroupLegendSize,
  type FieldSeparator,
  type FieldRhythm,
  type FormHeadingScale,
} from '../components/field/anatomy/field.variants'
export {
  FieldRowAnatomyProvider,
  useFieldRowParticipation,
} from '../components/field/anatomy/field-row-anatomy.context'

export {
  collectActiveFormItemBindings,
  findFormItemBindingConflict,
  findMissingFormItemBindingDeclaration,
  findResolverFormBindingConflict,
  formatFormItemBindingConflictMessage,
  formatFormItemMissingBindingDeclarationMessage,
  FORM_ITEM_BINDING_CONFLICT_SUFFIX,
  type ActiveFormItemBinding,
  type FormItemBindingConflict,
} from './config/form-item-visibility.lib'
export { areFormValuesEqual } from './session/form-values-equal.lib'
export {
  cloneFormBaselineValue,
  mergeParticipatingFormBaselineDocument,
} from './session/form-baseline-clone.lib'
export {
  isFormDocumentDiverged,
  isFormSubtreeDiverged,
  readFormValuePath,
  writeFormValuePath,
} from './session/form-document-divergence.lib'
export { omitHiddenFormPathsForItems } from './session/omit-hidden-form-values.lib'
export {
  FormSessionBaselineContext,
  FormSessionBaselineProvider,
  getFormSessionBaseline,
  getFormPersistedSessionBaseline,
  isFormInstanceDiverged,
  registerFormSessionBaseline,
  useFormBodyUnsaved,
  useFormSessionBaseline,
  useLateBaselineRegistration,
  useLateBaselineRegistrations,
  type LateBaselineRegistration,
  useOptionalFormSessionBaseline,
  useSchemaFormBaseline,
  useStandaloneFormBaseline,
  type FormSessionBaselineContextValue,
} from './session/form-session-baseline.client'

export { disableFormItems } from './config/disable-form-items.lib'
export { createMemoizedFormEvaluator } from './lifecycle/memoized-form-evaluator.lib'
export {
  FieldCommitSchedulerProvider,
  useFieldCommitScheduler,
} from './session/field-commit-scheduler.context'
export { useProgressiveFieldBinding } from './session/use-progressive-field-binding.client'
