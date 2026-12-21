import type { FieldLayoutRecommendation } from '../../components/field/anatomy/field-recommendation.types'
import type { FieldRecommendationResolveContext } from '../field-config/field-dynamic.types'
import {
  type FieldOption,
  type SelectFieldOptionListItem,
  isFieldOptionGroup,
} from '../field-config/field-options'
import {
  comboboxRowRecommendedAnnotation,
  formatChoiceRecommendationSummary,
  selectRowRecommendedMarkerLabel,
} from './choice-recommendation-copy.lib'
import type { FieldChoiceRecommendation } from './choice-recommendation.types'

export type ChoiceRecommendationControlKind =
  | 'select'
  | 'chips'
  | 'combobox-add'
  | 'combobox-annotate'

export type ProjectedChoiceValue = {
  id: string
  label: string
}

export type ChoiceRecommendationProjection = {
  eligible: readonly ProjectedChoiceValue[]
  suppressSummaryAndMarkers: boolean
  summaryText: string | null
  rowMarkerLabel: string
  comboboxAnnotation: string
  layout: FieldLayoutRecommendation | null
}

export type ChoiceRecommendationActionBuilder = (
  projection: Omit<ChoiceRecommendationProjection, 'layout'> & {
    eligible: readonly ProjectedChoiceValue[]
    summaryText: string | null
  },
  ctx: FieldRecommendationResolveContext,
) => FieldLayoutRecommendation | null

function selectionIsEmpty(
  controlKind: ChoiceRecommendationControlKind,
  value: string | string[] | undefined,
): boolean {
  if (controlKind === 'chips') {
    return !Array.isArray(value) || value.length === 0
  }
  if (controlKind === 'combobox-add') {
    if (Array.isArray(value)) return value.length === 0
    return value === undefined || value === ''
  }
  return value === undefined || value === ''
}

function selectableOptions(options: readonly FieldOption[]): FieldOption[] {
  return options.filter((option) => !option.disabled)
}

function resolveEligibleProjectedValues(
  input: FieldChoiceRecommendation,
  options: readonly FieldOption[],
  selectedIds: ReadonlySet<string>,
): ProjectedChoiceValue[] {
  const recommended = new Set(input.values)
  const eligible: ProjectedChoiceValue[] = []
  const seen = new Set<string>()

  for (const option of options) {
    if (!recommended.has(option.value)) continue
    if (option.disabled) continue
    if (selectedIds.has(option.value)) continue
    if (seen.has(option.value)) continue
    seen.add(option.value)
    eligible.push({ id: option.value, label: option.label })
  }

  return eligible
}

function everySelectableIsRecommended(
  selectable: readonly FieldOption[],
  eligibleIds: ReadonlySet<string>,
): boolean {
  if (selectable.length === 0) return false
  return selectable.every((option) => eligibleIds.has(option.value))
}

export function projectChoiceRecommendation(args: {
  input: FieldChoiceRecommendation
  controlKind: ChoiceRecommendationControlKind
  options: readonly FieldOption[]
  value: string | string[] | undefined
  disabled?: boolean
  actionBuilder?: ChoiceRecommendationActionBuilder
  ctx?: FieldRecommendationResolveContext
}): ChoiceRecommendationProjection {
  const emptyProjection: ChoiceRecommendationProjection = {
    eligible: [],
    suppressSummaryAndMarkers: false,
    summaryText: null,
    rowMarkerLabel: selectRowRecommendedMarkerLabel(),
    comboboxAnnotation: comboboxRowRecommendedAnnotation(args.input.source),
    layout: null,
  }

  if (args.disabled) return emptyProjection
  if (!selectionIsEmpty(args.controlKind, args.value)) return emptyProjection

  const selectedIds = new Set(
    Array.isArray(args.value) ? args.value : args.value ? [args.value] : [],
  )
  const eligible = resolveEligibleProjectedValues(args.input, args.options, selectedIds)
  if (eligible.length === 0) return emptyProjection

  const eligibleIdSet = new Set(eligible.map((entry) => entry.id))
  const selectable = selectableOptions(args.options)
  const suppressSummaryAndMarkers =
    (args.controlKind === 'select' || args.controlKind === 'chips') &&
    everySelectableIsRecommended(selectable, eligibleIdSet)

  const summaryText = suppressSummaryAndMarkers
    ? null
    : formatChoiceRecommendationSummary({
        source: args.input.source,
        choiceLabels: eligible.map((entry) => entry.label),
        eligibleCount: eligible.length,
        controlKind: args.controlKind,
      })

  const base = {
    eligible,
    suppressSummaryAndMarkers,
    summaryText,
    rowMarkerLabel: selectRowRecommendedMarkerLabel(),
    comboboxAnnotation: comboboxRowRecommendedAnnotation(args.input.source),
  }

  if (args.controlKind === 'select' || args.controlKind === 'chips') {
    return {
      ...base,
      layout:
        summaryText === null
          ? null
          : {
              kind: 'summary',
              text: summaryText,
            },
    }
  }

  if (args.controlKind === 'combobox-annotate') {
    return {
      ...base,
      layout: null,
    }
  }

  if (args.actionBuilder && args.ctx) {
    return {
      ...base,
      layout: args.actionBuilder(base, args.ctx),
    }
  }

  return {
    ...base,
    layout: summaryText
      ? {
          kind: 'summary',
          text: summaryText,
        }
      : null,
  }
}

export function decorateSelectFieldOptionList(
  options: readonly SelectFieldOptionListItem[],
  projection: ChoiceRecommendationProjection | null,
): SelectFieldOptionListItem[] {
  return options.map((item) =>
    isFieldOptionGroup(item)
      ? { ...item, options: decorateOptionsWithChoiceProjection(item.options, projection) }
      : (decorateOptionsWithChoiceProjection([item], projection)[0] ?? item),
  )
}

export function decorateOptionsWithChoiceProjection(
  options: readonly FieldOption[],
  projection: ChoiceRecommendationProjection | null,
): FieldOption[] {
  if (!projection || projection.suppressSummaryAndMarkers || projection.eligible.length === 0) {
    return [...options]
  }

  const markerIds = new Set(projection.eligible.map((entry) => entry.id))
  return options.map((option) => {
    if (!markerIds.has(option.value) || option.disabled) return option
    if (option.disabledReason) return option
    if (option.trailing?.text) return option
    return {
      ...option,
      trailing: { text: projection.rowMarkerLabel, variant: 'quiet' as const },
      trailingScope: 'item' as const,
    }
  })
}

export function decorateFieldOptionsWithComboboxAnnotations(
  options: readonly FieldOption[],
  projection: ChoiceRecommendationProjection | null,
): FieldOption[] {
  if (!projection || projection.eligible.length === 0) return [...options]
  const markerIds = new Set(projection.eligible.map((entry) => entry.id))
  const annotation = projection.comboboxAnnotation

  return options.map((option) => {
    if (!markerIds.has(option.value) || option.disabled) return option
    return applyComboboxRecommendationAnnotation(option, annotation)
  })
}

/** Merges popup annotation into metadata/description without rewriting genuine descriptions. */
export function applyComboboxRecommendationAnnotation(
  option: FieldOption,
  annotation: string,
): FieldOption {
  if (option.disabled && option.disabledReason) return option

  const description = option.description
  if (description && description !== annotation) {
    if (option.trailing?.text) return option
    return {
      ...option,
      trailing: { text: annotation, variant: 'quiet' },
      trailingScope: 'item',
    }
  }

  return {
    ...option,
    description: description ?? annotation,
  }
}
