import { defaultDiceFormulaForMode } from '../../components/field/dice-formula-field/dice-formula-field.lib'
import {
  isInlineSentenceBoundSegment,
  isInlineSentenceJoinedPairSegment,
} from '../../components/field/inline-sentence-field/inline-sentence-field.lib'
import type { InlineSentenceSegment } from '../../components/field/inline-sentence-field/inline-sentence-field.types'
import type { EditableGridValue } from '../../components/field/editable-grid-field/editable-grid.client'
import { resolveColumnsCollapseSequence } from '../config/form-columns-collapse.lib'

import type { FieldType } from './field-base.types'
import type { FieldConfig } from './field-config.types'
import type {
  ChooseFromChipsFieldConfig,
  ChipsFieldConfig,
  ComboboxFieldConfig,
  InlineChooseCountFieldConfig,
} from './choice-fields.types'
import type {
  EditableGridColumnConfig,
  EditableGridFieldConfig,
  InlineSentenceFieldConfig,
  JoinedPairFieldConfig,
  LevelRangeFieldConfig,
} from './composite-fields.types'
import type { DiceFormulaFieldConfig } from './dice-fields.types'
import { writeFormValuePath } from '../session/form-document-divergence.lib'
import type { JoinedPairSelectOccupantConfig } from '../../components/field/joined-pair-field/joined-pair-field.types'
import type { FormItem } from './form-item.types'
import { flattenFields } from './form-item-walk.lib'
import { isRowSlotItem } from './row-field.lib'

const TYPE_DEFAULTS: Record<FieldType, unknown> = {
  text: '',
  textSuggestions: '',
  number: undefined,
  textarea: '',
  select: '',
  radio: '',
  radioCard: '',
  segmentedControl: '',
  checkbox: false,
  boolean: false,
  switch: false,
  json: '',
  richtext: '',
  markdown: '',
  file: [],
  chips: [],
  combobox: [],
  editableGrid: {},
  diceFormula: defaultDiceFormulaForMode('optional'),
  inputSelect: {},
  inputUnit: undefined,
  chooseFromChips: [],
  inlineChooseCount: undefined,
  inlineSentence: undefined,
  joinedPair: undefined,
  levelRange: undefined,
  rollValue: undefined,
}

function assignDefaultAtPath(values: Record<string, unknown>, path: string, value: unknown): void {
  if (!path.includes('.')) {
    values[path] = value
    return
  }
  const next = writeFormValuePath(values, path, value) as Record<string, unknown>
  for (const key of Object.keys(values)) {
    if (!(key in next)) delete values[key]
  }
  Object.assign(values, next)
}

function joinedPairSelectDefault(
  occupant: JoinedPairSelectOccupantConfig,
  required: boolean | undefined,
): string | number | undefined {
  if (occupant.defaultValue !== undefined) return occupant.defaultValue
  if (occupant.clearable && !required) return undefined
  return TYPE_DEFAULTS.select as string
}

function assignInlineSentenceJoinedPairDefaults(
  segment: Extract<InlineSentenceSegment, { kind: 'joinedPair' }>,
  values: Record<string, unknown>,
): void {
  const { start, end } = segment
  if (start.kind === 'number') {
    assignDefaultAtPath(values, start.name, start.defaultValue ?? TYPE_DEFAULTS.number)
  } else if (start.kind === 'select') {
    const startDefault = joinedPairSelectDefault(start, undefined)
    if (startDefault !== undefined) {
      assignDefaultAtPath(values, start.name, startDefault)
    }
  }
  if (end.kind === 'select' && end.name) {
    const endDefault = joinedPairSelectDefault({ ...end, name: end.name }, undefined)
    if (endDefault !== undefined) {
      assignDefaultAtPath(values, end.name, endDefault)
    }
  }
}

function assignInlineSentenceDefaults(
  field: InlineSentenceFieldConfig,
  values: Record<string, unknown>,
): void {
  for (const segment of field.segments) {
    if (isInlineSentenceJoinedPairSegment(segment)) {
      assignInlineSentenceJoinedPairDefaults(segment, values)
      continue
    }
    if (!isInlineSentenceBoundSegment(segment)) continue
    const explicit = segment.defaultValue
    if (segment.kind === 'number') {
      assignDefaultAtPath(values, segment.name, explicit ?? TYPE_DEFAULTS.number)
      continue
    }
    const segmentDefault =
      segment.kind === 'select' && segment.clearable
        ? (explicit ?? undefined)
        : (explicit ?? TYPE_DEFAULTS.select)
    if (segmentDefault !== undefined) {
      assignDefaultAtPath(values, segment.name, segmentDefault)
    }
  }

  if (field.below) {
    assignDefaultAtPath(values, field.below.name, field.below.defaultValue ?? TYPE_DEFAULTS.chips)
  }
}

function emptyEditableGridValue(
  columns: EditableGridColumnConfig[],
  rowCount: number,
): EditableGridValue {
  return Object.fromEntries(
    columns.map((column) => [column.key, Array.from({ length: rowCount }, () => null)]),
  )
}

/** Type-appropriate default for a single field; an explicit `defaultValue` wins. */
export function fieldDefaultValue(field: FieldConfig): unknown {
  const explicit = (field as { defaultValue?: unknown }).defaultValue
  if (explicit !== undefined || field.omitImplicitDefault) return explicit
  if (field.type === 'chips' || field.type === 'combobox') {
    const multiField = field as ChipsFieldConfig | ComboboxFieldConfig
    if (multiField.multiple === false) {
      // Optional single-select controls use `undefined` (not `''`) so optional
      // Zod enums validate; required fields keep the empty-string sentinel.
      return field.required ? '' : undefined
    }
    return []
  }
  if (field.type === 'editableGrid') {
    const gridField = field as EditableGridFieldConfig
    return emptyEditableGridValue(gridField.columns, gridField.rowCount)
  }
  if (field.type === 'diceFormula') {
    const diceField = field as DiceFormulaFieldConfig
    return defaultDiceFormulaForMode(
      diceField.modifierMode ?? 'optional',
      diceField.modifierOperators,
    )
  }
  if (field.type === 'select') {
    const selectField = field as { clearable?: boolean }
    if (selectField.clearable && !field.required) return undefined
  }
  return TYPE_DEFAULTS[field.type]
}

function assignLevelRangeDefaults(
  field: LevelRangeFieldConfig,
  values: Record<string, unknown>,
): void {
  const minName = field.minName ?? field.name
  const maxName = field.maxName ?? 'maxLevel'
  assignDefaultAtPath(values, minName, field.defaultMinValue ?? TYPE_DEFAULTS.number)
  assignDefaultAtPath(values, maxName, field.defaultMaxValue ?? TYPE_DEFAULTS.number)
}

function assignDependentFieldDefaults(field: FieldConfig, values: Record<string, unknown>): void {
  if (field.type === 'chooseFromChips') {
    const chooseField = field as ChooseFromChipsFieldConfig
    assignDefaultAtPath(
      values,
      chooseField.chooseName,
      chooseField.chooseDefaultValue ?? TYPE_DEFAULTS.number,
    )
    return
  }

  if (field.type !== 'inlineChooseCount') return

  const inlineField = field as InlineChooseCountFieldConfig
  const selectName = inlineField.selectName
  if (!selectName) return

  const selectDefault =
    inlineField.selectDefaultValue ?? (inlineField.selectRequired ? '' : undefined)
  if (selectDefault !== undefined) {
    assignDefaultAtPath(values, selectName, selectDefault)
  }
}

function assignJoinedPairDefaults(
  field: JoinedPairFieldConfig,
  values: Record<string, unknown>,
): void {
  const { start, end } = field
  if (start.kind === 'number') {
    assignDefaultAtPath(values, start.name, start.defaultValue ?? TYPE_DEFAULTS.number)
  } else if (start.kind === 'select') {
    const startDefault = joinedPairSelectDefault(start, field.required)
    if (startDefault !== undefined) {
      assignDefaultAtPath(values, start.name, startDefault)
    }
  }
  if (end.kind === 'select' && end.name) {
    const endDefault = joinedPairSelectDefault({ ...end, name: end.name }, field.required)
    if (endDefault !== undefined) {
      assignDefaultAtPath(values, end.name, endDefault)
    }
  }
}

function assignFieldDefaultValues(field: FieldConfig, values: Record<string, unknown>): void {
  if (field.type === 'inlineSentence') {
    assignInlineSentenceDefaults(field, values)
    return
  }

  if (field.type === 'joinedPair') {
    assignJoinedPairDefaults(field, values)
    return
  }

  if (field.type === 'levelRange') {
    assignLevelRangeDefaults(field as LevelRangeFieldConfig, values)
    return
  }

  if (field.type === 'rollValue') {
    // Dice suggestions are presentation-only. They are not form defaultValues.
    return
  }

  const value = fieldDefaultValue(field)
  // Writing even an undefined leaf would create its optional parent object.
  if (value !== undefined || !field.omitImplicitDefault) {
    assignDefaultAtPath(values, field.name, value)
  }
  assignDependentFieldDefaults(field, values)
}

/**
 * Builds the default values for one array item from its field configs.
 * Pass the result to `useFieldArray`'s `append()` when adding a new row.
 */
export function buildItemDefaultValues(itemFields: FormItem[]): Record<string, unknown> {
  const values: Record<string, unknown> = {}
  for (const field of flattenFields(itemFields)) {
    assignFieldDefaultValues(field, values)
  }
  return values
}

function applyFormItemDefaultValues(item: FormItem, values: Record<string, unknown>): void {
  if (!('kind' in item)) {
    assignFieldDefaultValues(item, values)
    return
  }

  switch (item.kind) {
    case 'row':
      for (const field of item.fields) {
        if (isRowSlotItem(field)) continue
        assignFieldDefaultValues(field, values)
      }
      break
    case 'group':
      Object.assign(values, buildDefaultValues(item.fields as FormItem[]))
      break
    case 'columns':
      Object.assign(
        values,
        buildDefaultValues(resolveColumnsCollapseSequence(item.columns, item.collapseOrder)),
      )
      break
    case 'dependent':
      assignFieldDefaultValues(item.controller, values)
      Object.assign(values, buildDefaultValues(item.dependents.fields as FormItem[]))
      break
    case 'array':
      values[item.name] = []
      break
    case 'slot':
    case 'display':
      break
  }
}

/** Builds the `defaultValues` object RHF needs from a form's items. */
export function buildDefaultValues(items: FormItem[]): Record<string, unknown> {
  const values: Record<string, unknown> = {}
  for (const item of items) {
    applyFormItemDefaultValues(item, values)
  }
  return values
}
