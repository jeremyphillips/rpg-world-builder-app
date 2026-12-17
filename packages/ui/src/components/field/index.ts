export {
  assembleComboboxOptionSearchDocument,
  optionMatchesQuery,
  rankOptionsByQuery,
  scoreOptionQuery,
  type LabelValueMetadataOption,
} from './shared/option-query.lib'
export { Input, type InputProps } from './primitives/input/input.client'
export {
  InputActionGroup,
  type InputActionGroupActionProps,
  type InputActionGroupProps,
} from './primitives/input/input-action-group.client'
export {
  NumberInput,
  type NumberInputDigits,
  type NumberInputProps,
} from './primitives/number-input/number-input.client'
export {
  NumberStepper,
  NumberStepperStepButton,
  type NumberStepperDigits,
  type NumberStepperMinAction,
  type NumberStepperProps,
  type NumberStepperSignDisplay,
} from './primitives/number-stepper/number-stepper.client'
export { Textarea, type TextareaProps } from './primitives/textarea/textarea.client'
export {
  fieldControlTriggerCursorClasses,
  fieldControlVariants,
  textareaVariants,
  fieldWidthVariants,
  resolveFieldWidthClassName,
  type FieldControlVariantProps,
  type TextareaVariantProps,
  type FieldWidthVariantProps,
  type FieldWidth,
} from './anatomy/field-control.variants'
export { DEFAULT_FIELD_SIZE } from './anatomy/field-sizing.variants'
export {
  usePrimitiveControlSize,
  resolvePrimitiveControlSize,
} from './anatomy/field-primitive-control-size.client'
export {
  fieldControlSizeClasses,
  fieldDigitSizeClasses,
  fieldDigitTrailingColumnClasses,
  fieldDigitTrailingPaddingClasses,
  buttonTextSizeToComboboxFieldSize,
  COMBOBOX_SEARCH_FIELD_SIZE_FOR_ICON_BUTTON,
  resolveComboboxSearchFieldSizeForButtonSize,
  fieldSizeToArrayAddButtonSize,
  fieldSizeToAttachedButtonSize,
  INLINE_HEADER_ACTION_BUTTON_SIZE,
  resolveArrayAddButtonSize,
  resolveAttachedButtonSize,
  fieldSizeTypographyClasses,
  fieldTextareaSizeClasses,
  type FieldSizeToken,
} from './anatomy/field-sizing.variants'
export {
  Field,
  FieldHintText,
  FieldLabelAssociation,
  useFieldRootContext,
  type FieldSize,
  type FieldRootProps,
  type FieldLabelProps,
  type FieldLabelAssociationProps,
  type FieldControlProps,
  type FieldHintProps,
  type FieldErrorProps,
  fieldRowParticipationClasses,
} from './anatomy/field.client'
export {
  FloatingLabelField,
  type FloatingLabelFieldProps,
} from './anatomy/floating-label-field.client'
export { withFloatingLabelSizingLabel } from './anatomy/floating-label-field.lib'
export {
  fieldCaptionTypographyVariants,
  type FieldCaptionSize,
} from './anatomy/field-caption.variants'
export {
  FieldLabelContent,
  FieldRadiogroupLabel,
  type FieldLabelContentProps,
  type FieldRadiogroupLabelProps,
} from './anatomy/field-label-content'
export { FormField } from './anatomy/form-field'
export { FieldLayout, type FieldLayoutProps } from './anatomy/field-layout'
export type {
  FieldRecommendation,
  FieldRecommendationAction,
  FieldRecommendationGroup,
  FieldRecommendationItem,
  FieldLayoutRecommendation,
} from './anatomy/field-recommendation.types'
export { isFieldRecommendationGroup } from './anatomy/field-recommendation.types'
export {
  FieldRecommendationInline,
  FieldRecommendationGroupView,
  type FieldRecommendationInlineProps,
  type FieldRecommendationGroupProps,
} from './anatomy/field-recommendation.client'
export { resolveFieldLayoutRecommendation } from './anatomy/field-recommendation.lib'
export {
  FieldControlRegion,
  FieldLabelRegion,
  FieldMessageRegion,
  type FieldAnatomyRegionProps,
} from './anatomy/field-anatomy-regions'
export { TextField, type TextFieldProps } from './text-field/text-field'
export { TextFieldTrailingActionControl } from './text-field/text-field-trailing-action.client'
export {
  SearchBar,
  type SearchBarAppearance,
  type SearchBarProps,
} from './search-bar/search-bar.client'
export {
  resolveSearchBarControlSize,
  searchBarControlHeightClass,
  type ResolveSearchBarControlSizeOptions,
} from './search-bar/search-bar-control-size.lib'
export {
  TextSuggestionsField,
  type TextSuggestionsFieldProps,
} from './text-suggestions-field/text-suggestions-field.client'
export { TextareaField, type TextareaFieldProps } from './textarea-field/textarea-field'
export { OptionalDisclosureAction } from './anatomy/optional-disclosure-action.client'
export { NumberField, type NumberFieldProps } from './number-field/number-field'
export {
  DiceFormulaField,
  type DiceFormulaFieldProps,
} from './dice-formula-field/dice-formula-field.client'
export {
  DEFAULT_DICE_FORMULA_VALUE,
  DEFAULT_DICE_FORMULA_WITH_MODIFIER,
  DICE_FORMULA_OPERATORS,
  defaultDiceFormulaForMode,
  formatDiceFormula,
  resolveDiceFormulaValue,
  type DiceFormulaLabelPosition,
  type DiceFormulaModifier,
  type DiceFormulaModifierMode,
  type DiceFormulaValue,
} from './dice-formula-field/dice-formula-field.lib'
export {
  SelectField,
  type SelectFieldProps,
  type SelectFieldOption,
  type SelectLabelPosition,
} from './select-field/select-field'
export {
  FieldReadOnlyValue,
  FieldReadOnlyValueField,
  type FieldReadOnlyValueProps,
  type FieldReadOnlyValueFieldProps,
} from './anatomy/field-read-only-value.client'
export { CheckboxField, type CheckboxFieldProps } from './checkbox-field/checkbox-field'
export { SwitchField, type SwitchFieldProps } from './switch-field/switch-field'
export {
  RadioGroupField,
  type RadioGroupFieldProps,
  type RadioGroupFieldOption,
} from './radio-group-field/radio-group-field'
export {
  RadioOptionCard,
  RadioOptionCardTitleAdornment,
  type RadioOptionCardProps,
  type RadioOptionCardEmbeddedSlotTone,
} from './radio-group-field/radio-option-card.client'
export {
  RadioCardField,
  type RadioCardFieldProps,
  type RadioCardOptionGroup,
} from './radio-group-field/radio-card-field'
export { JsonField, type JsonFieldProps } from './json-field/json-field.client'
export { RichTextField, type RichTextFieldProps } from './rich-text-field/rich-text-field'
export { MarkdownField, type MarkdownFieldProps } from './markdown-field/markdown-field.client'
export {
  FieldGroup,
  type FieldGroupChrome,
  type FieldGroupDisclosure,
  type FieldGroupLegendDisclosure,
  type FieldGroupSummary,
  type FieldGroupSummaryDisclosure,
  type FieldGroupDialogDisclosure,
  type FieldGroupLegendSize,
  type FieldGroupProps,
  type FormHeadingScale,
} from './groups/field-group'
export type { FieldChrome } from './anatomy/field-chrome.variants'
export {
  fieldAnatomyStackVariants,
  fieldArrayItemListClasses,
  fieldArrayItemVariants,
  fieldInlineCheckboxControlColumnClasses,
  fieldInlineControlRowClasses,
  fieldInlineSentenceClasses,
  fieldInlineSwitchControlColumnClasses,
  fieldInlineToggleRowClasses,
  fieldLabelContentClusterClasses,
  fieldLabelHintStackClasses,
  fieldHeadingRegionVariants,
  fieldLabelRegionVariants,
  fieldLabelVariants,
  fieldMessageRegionVariants,
  fieldControlRegionClasses,
  fieldSeparatorVariants,
  fieldStackRhythmVariants,
  fieldSettingsRowClasses,
  formDependentInsetSpacing,
  resolveFormInsetPaddingClasses,
  type FieldHintPosition,
  type FieldLabelPlacement,
  type FieldLabelPosition,
  type FieldSeparator,
  type FieldStackLayout,
  type FieldRhythm,
} from './anatomy/field.variants'
export {
  fieldControlBandVariants,
  fieldRowVariants,
  type FieldControlBand,
  type FieldControlBandVariantProps,
  type FieldRowAlignment,
  type FieldRowLayout,
  type FieldRowVariantProps,
} from './anatomy/field-control-band.variants'
export {
  mapFormLabelPositionToLayout,
  resolveFieldActionBandClassName,
  resolveFieldPresentation,
  resolveFieldRowClasses,
  type FieldLabelLayout,
  type FieldPresentationConfig,
  type FieldRowConfig,
  type FieldRowPresentation,
} from './groups/field-row-presentation.lib'
export {
  FIELD_WIDTH_FIXED_TRACKS,
  FIELD_WIDTH_FRACTION_MAX_PERCENT,
  FIELD_WIDTH_FRACTION_WEIGHTS,
  resolveFieldRowColumnTracks,
  type FieldRowColumnTrackStrategy,
  type ResolveFieldRowColumnTracksResult,
} from './groups/field-row-column-tracks.lib'
export {
  resolveDependentNestClasses,
  resolveDependentPresentation,
  resolveDependentSectionStackClasses,
  type FormSurfaceHost,
  type ResolvedDependentPresentation,
} from './anatomy/field-dependent.variants'
export { resolveFieldRailClasses, type FieldRailTone } from './groups/field-rail.variants'
export { FieldRow, type FieldRowProps } from './groups/field-row'
export {
  ComboboxOptionRow,
  type ComboboxOptionRowProps,
} from './combobox-field/combobox-option-row.client'
export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator,
} from './primitives/select/select.client'
export {
  assertSelectCompactSizing,
  isSelectCompactTrigger,
  resolveSelectSizingGhostLabels,
} from './primitives/select/select-trigger.lib'
export { FileField, type FileFieldProps } from './file-field/file-field.client'
export {
  ChipsField,
  ChipsFieldOptions,
  type ChipsFieldProps,
  type ChipsFieldOptionsProps,
} from './chips-field/chips-field.client'
export {
  ChooseFromChipsField,
  type ChooseFromChipsFieldProps,
} from './choose-from-chips-field/choose-from-chips-field.client'
export {
  ComboboxField,
  type ComboboxFieldProps,
  type ComboboxFieldOption,
  type ComboboxRenderOption,
  type ComboboxRenderSelectedItem,
  type ComboboxSelectedItemRenderContext,
} from './combobox-field/combobox-field.client'
export {
  InputSelectField,
  InputUnitField,
  type InputSelectFieldProps,
  type InputUnitFieldProps,
} from './input-select-field/input-select-field.client'
export {
  JoinedPairFieldForm,
  type JoinedPairFieldFormProps,
} from './joined-pair-field/joined-pair-field-form.client'
export type { InputSelectOption } from './input-select-field/input-select-field.lib'
export {
  EditableGrid,
  createEditableGridValue,
  type EditableGridProps,
  type EditableGridColumn,
  type EditableGridTemplate,
  type EditableGridTemplates,
  type EditableGridValue,
} from './editable-grid-field/editable-grid.client'
