import type { FieldNoun } from '@rpg/contracts'

import type { FieldDigits } from '../../../components/field/anatomy/field-digit-metrics'
import type { FieldWidth } from '../../../components/field/anatomy/field-control.variants'
import type { SelectLabelPosition } from '../../../components/field/select-field/select-field'
import type {
  ComboboxFieldConfig,
  FieldConfig,
  JoinedPairFieldConfig,
  NumberFieldConfig,
  RichTextFieldConfig,
  RollValueFieldConfig,
  TextFieldConfig,
} from '../../field-config'
import type { TrailingFieldActionConfig } from '../../field-config/field-base.types'
import type {
  JoinedPairEndOccupantConfig,
  JoinedPairStartOccupantConfig,
} from '../../../components/field/joined-pair-field/joined-pair-field.types'
import {
  booleanValueBinding,
  booleanValuePopulated,
  choiceValuePopulated,
  joinedPairValuePopulated,
  numberValuePopulated,
  richTextValueBinding,
  rollValueValueBinding,
  selectValueBinding,
  textValueBinding,
  type ValueBinding,
} from '../presence/value-binding'

export const TEXT_CONTROL_KEYS = [
  'label',
  'placeholder',
  'inputType',
  'autoComplete',
  'disabled',
  'trailingAction',
] as const

export type TextControlProjection = {
  label: string
  placeholder?: string
  inputType?: TextFieldConfig['inputType']
  autoComplete?: string
  disabled?: boolean
  trailingAction?: TrailingFieldActionConfig
}

export function projectTextControl(config: FieldConfig): TextControlProjection {
  if (config.type !== 'text') {
    throw new Error('projectTextControl received a non-text field')
  }
  return {
    label: config.label,
    placeholder: config.placeholder,
    inputType: config.inputType,
    autoComplete: config.autoComplete,
    disabled: config.disabled,
    trailingAction: config.trailingAction,
  }
}

export function textRegistrationValue(_config: FieldConfig): ValueBinding {
  return textValueBinding
}

export const TEXTAREA_CONTROL_KEYS = ['label', 'placeholder', 'rows', 'disabled'] as const

export type TextareaControlProjection = {
  label: string
  placeholder?: string
  rows?: number
  disabled?: boolean
}

export function projectTextareaControl(config: FieldConfig): TextareaControlProjection {
  if (config.type !== 'textarea') {
    throw new Error('projectTextareaControl received a non-textarea field')
  }
  return {
    label: config.label,
    placeholder: config.placeholder,
    rows: config.rows,
    disabled: config.disabled,
  }
}

export const RICH_TEXT_CONTROL_KEYS = [
  'label',
  'disabled',
  'linkable',
  'codeBlocks',
  'tables',
  'internalLinkOptions',
  'contentTypeOptions',
] as const

export type RichTextControlProjection = Pick<
  RichTextFieldConfig,
  | 'label'
  | 'disabled'
  | 'linkable'
  | 'codeBlocks'
  | 'tables'
  | 'internalLinkOptions'
  | 'contentTypeOptions'
>

export function projectRichTextControl(config: FieldConfig): RichTextControlProjection {
  if (config.type !== 'richtext') {
    throw new Error('projectRichTextControl received a non-richtext field')
  }
  return {
    label: config.label,
    disabled: config.disabled,
    linkable: config.linkable,
    codeBlocks: config.codeBlocks,
    tables: config.tables,
    internalLinkOptions: config.internalLinkOptions,
    contentTypeOptions: config.contentTypeOptions,
  }
}

export function richTextRegistrationValue(_config: FieldConfig): ValueBinding {
  return richTextValueBinding
}

export const NUMBER_CONTROL_KEYS = [
  'label',
  'placeholder',
  'disabled',
  'control',
  'inputWidth',
  'step',
  'min',
  'max',
  'digits',
  'labelPosition',
  'emptySeed',
  'defaultValue',
] as const

export type NumberControlProjection = {
  label: string
  placeholder?: string
  disabled?: boolean
  control?: NumberFieldConfig['control']
  inputWidth?: FieldWidth
  step?: number
  min?: number
  max?: number
  digits?: FieldDigits
  labelPosition?: NumberFieldConfig['labelPosition']
  emptySeed?: number
  defaultValue?: number
}

export function projectNumberControl(config: FieldConfig): NumberControlProjection {
  if (config.type !== 'number') {
    throw new Error('projectNumberControl received a non-number field')
  }
  return {
    label: config.label,
    placeholder: config.placeholder,
    disabled: config.disabled,
    control: config.control,
    inputWidth: config.inputWidth,
    step: config.step,
    min: config.min,
    max: config.max,
    digits: config.digits,
    labelPosition: config.labelPosition,
    emptySeed: config.emptySeed,
    defaultValue: config.defaultValue,
  }
}

export function numberRegistrationValue(config: FieldConfig): ValueBinding {
  const numberConfig = config.type === 'number' ? config : undefined
  return {
    isPopulated: numberValuePopulated,
    clearValue: undefined,
    seedValue: numberConfig?.emptySeed ?? numberConfig?.min ?? numberConfig?.defaultValue ?? 0,
  }
}

export function numberDisclosureEnabled(config: FieldConfig): boolean {
  return config.type === 'number' && config.control === 'stepper'
}

export const COMBOBOX_CONTROL_KEYS = [
  'type',
  'name',
  'label',
  'disabled',
  'required',
  'multiple',
  'min',
  'max',
  'placeholder',
  'closedPlaceholderIntent',
  'noun',
  'searchPlaceholder',
  'enableSearch',
  'options',
  'optionsResolve',
  'defaultValue',
  'omitImplicitDefault',
  'renderSelectedItem',
  'resolveFilteredOptions',
  'resolveOptionLabel',
  'filterSelects',
  'recommendation',
] as const

export type ComboboxControlProjection = Pick<
  ComboboxFieldConfig,
  (typeof COMBOBOX_CONTROL_KEYS)[number]
>

export function projectComboboxControl(config: FieldConfig): ComboboxControlProjection {
  if (config.type !== 'combobox') {
    throw new Error('projectComboboxControl received a non-combobox field')
  }
  return {
    type: config.type,
    name: config.name,
    label: config.label,
    disabled: config.disabled,
    required: config.required,
    multiple: config.multiple,
    min: config.min,
    max: config.max,
    placeholder: config.placeholder,
    closedPlaceholderIntent: config.closedPlaceholderIntent,
    noun: config.noun,
    searchPlaceholder: config.searchPlaceholder,
    enableSearch: config.enableSearch,
    options: config.options,
    optionsResolve: config.optionsResolve,
    defaultValue: config.defaultValue,
    omitImplicitDefault: config.omitImplicitDefault,
    renderSelectedItem: config.renderSelectedItem,
    resolveFilteredOptions: config.resolveFilteredOptions,
    resolveOptionLabel: config.resolveOptionLabel,
    filterSelects: config.filterSelects,
    recommendation: config.recommendation,
  }
}

export function comboboxRegistrationValue(config: FieldConfig): ValueBinding {
  const multiple = config.type === 'combobox' ? config.multiple !== false : true
  return {
    isPopulated: (value) => choiceValuePopulated(value, multiple),
    clearValue: multiple ? [] : '',
    seedValue: multiple ? [] : '',
  }
}

export const SELECT_CONTROL_KEYS = [
  'label',
  'placeholder',
  'disabled',
  'digits',
  'sizingLabel',
  'sizingLabels',
  'labelPosition',
  'clearable',
  'clearAccessibleName',
  'noun',
] as const

export type SelectControlProjection = {
  label: string
  placeholder?: string
  disabled?: boolean
  digits?: FieldDigits
  sizingLabel?: string
  sizingLabels?: readonly string[]
  labelPosition?: SelectLabelPosition
  clearable?: boolean
  clearAccessibleName?: string
  noun?: FieldNoun
}

export function projectSelectControl(config: FieldConfig): SelectControlProjection {
  if (config.type !== 'select') {
    throw new Error('projectSelectControl received a non-select field')
  }
  return {
    label: config.label,
    placeholder: config.placeholder,
    disabled: config.disabled,
    digits: config.digits,
    sizingLabel: config.sizingLabel,
    sizingLabels: config.sizingLabels,
    labelPosition: config.labelPosition,
    clearable: config.clearable,
    clearAccessibleName: config.clearAccessibleName,
    noun: config.noun,
  }
}

export function selectRegistrationValue(_config: FieldConfig): ValueBinding {
  return selectValueBinding
}

export const TEXT_SUGGESTIONS_CONTROL_KEYS = ['label', 'placeholder', 'disabled'] as const

export type TextSuggestionsControlProjection = {
  label: string
  placeholder?: string
  disabled?: boolean
}

export function projectTextSuggestionsControl(
  config: FieldConfig,
): TextSuggestionsControlProjection {
  if (config.type !== 'textSuggestions') {
    throw new Error('projectTextSuggestionsControl received a non-text-suggestions field')
  }
  return {
    label: config.label,
    placeholder: config.placeholder,
    disabled: config.disabled,
  }
}

export function textSuggestionsRevisionDependsOn(config: FieldConfig): readonly string[] {
  return config.type === 'textSuggestions' ? config.suggestions.dependsOn : []
}

export const BOOLEAN_CONTROL_KEYS = ['label', 'disabled'] as const

export type BooleanControlProjection = {
  label: string
  disabled?: boolean
}

export function projectBooleanControl(config: FieldConfig): BooleanControlProjection {
  if (config.type !== 'boolean') {
    throw new Error('projectBooleanControl received a non-boolean field')
  }
  return {
    label: config.label,
    disabled: config.disabled,
  }
}

export function booleanRegistrationValue(config: FieldConfig): ValueBinding {
  if (config.type !== 'boolean') {
    throw new Error('booleanRegistrationValue received a non-boolean field')
  }
  if (
    config.optionalDisclosure &&
    Object.prototype.hasOwnProperty.call(config.optionalDisclosure, 'absentValue')
  ) {
    const { absentValue } = config.optionalDisclosure
    return {
      isPopulated: booleanValuePopulated,
      clearValue: absentValue,
      seedValue: true,
    }
  }
  return booleanValueBinding
}

export function projectJoinedPairStart(
  start: JoinedPairStartOccupantConfig,
): JoinedPairStartOccupantConfig {
  if (start.kind === 'number') {
    return {
      kind: 'number',
      name: start.name,
      min: start.min,
      max: start.max,
      step: start.step,
      digits: start.digits,
      defaultValue: start.defaultValue,
      placeholder: start.placeholder,
      formatGrouped: start.formatGrouped,
      ariaLabel: start.ariaLabel,
    }
  }
  return {
    kind: 'select',
    name: start.name,
    options: start.options,
    optionsResolve: start.optionsResolve,
    defaultValue: start.defaultValue,
    digits: start.digits,
    sizingLabel: start.sizingLabel,
    sizingLabels: start.sizingLabels,
    placeholder: start.placeholder,
    ariaLabel: start.ariaLabel,
    allowCustom: start.allowCustom,
    clearable: start.clearable,
    customMin: start.customMin,
    customMax: start.customMax,
  }
}

export function projectJoinedPairEnd(
  end: JoinedPairEndOccupantConfig,
): JoinedPairEndOccupantConfig {
  if (end.kind === 'label') {
    return { kind: 'label', text: end.text, ariaLabel: end.ariaLabel }
  }
  return {
    kind: 'select',
    ...(end.name ? { name: end.name } : {}),
    options: end.options,
    optionsResolve: end.optionsResolve,
    defaultValue: end.defaultValue,
    digits: end.digits,
    sizingLabel: end.sizingLabel,
    sizingLabels: end.sizingLabels,
    placeholder: end.placeholder,
    ariaLabel: end.ariaLabel,
    allowCustom: end.allowCustom,
    clearable: end.clearable,
    customMin: end.customMin,
    customMax: end.customMax,
  }
}

export const JOINED_PAIR_CONTROL_KEYS = [
  'label',
  'disabled',
  'required',
  'width',
  'info',
  'start',
  'end',
] as const

export type JoinedPairControlProjection = {
  label: string
  disabled?: boolean
  required?: boolean
  width?: JoinedPairFieldConfig['width']
  info?: JoinedPairFieldConfig['info']
  start: JoinedPairStartOccupantConfig
  end: JoinedPairEndOccupantConfig
}

export function projectJoinedPairControl(config: FieldConfig): JoinedPairControlProjection {
  if (config.type !== 'joinedPair') {
    throw new Error('projectJoinedPairControl received a non-joined-pair field')
  }
  return {
    label: config.label,
    disabled: config.disabled,
    required: config.required,
    width: config.width,
    info: config.info,
    start: projectJoinedPairStart(config.start),
    end: projectJoinedPairEnd(config.end),
  }
}

export function joinedPairRegistrationValue(_config: FieldConfig): ValueBinding {
  return {
    isPopulated: joinedPairValuePopulated,
    clearValue: undefined,
    seedValue: undefined,
  }
}

export const ROLL_VALUE_CONTROL_KEYS = [
  'label',
  'disabled',
  'required',
  'width',
  'info',
  'faces',
  'countMin',
  'countMax',
  'modifierMin',
  'modifierMax',
  'defaultCount',
  'defaultFaces',
] as const

export type RollValueControlProjection = Pick<
  RollValueFieldConfig,
  (typeof ROLL_VALUE_CONTROL_KEYS)[number]
>

export function projectRollValueControl(config: FieldConfig): RollValueControlProjection {
  if (config.type !== 'rollValue') {
    throw new Error('projectRollValueControl received a non-roll-value field')
  }
  return {
    label: config.label,
    disabled: config.disabled,
    required: config.required,
    width: config.width,
    info: config.info,
    faces: config.faces,
    countMin: config.countMin,
    countMax: config.countMax,
    modifierMin: config.modifierMin,
    modifierMax: config.modifierMax,
    defaultCount: config.defaultCount,
    defaultFaces: config.defaultFaces,
  }
}

export function rollValueRegistrationValue(_config: FieldConfig): ValueBinding {
  return rollValueValueBinding
}
