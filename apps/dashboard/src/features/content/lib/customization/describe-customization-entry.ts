import type {
  OverlayChangeEntry,
  OverlayChangeSetIdentityContext,
  OverlayFieldChange,
} from '@rpg/contracts'

import type { ContentFormCtx } from '../forms/registry/content-form-registry'
import {
  buildCustomizationFieldIndex,
  collectFormItemsForIndex,
  listFieldConfigsForPaths,
  resolveSafeCollectionFieldLabel,
  resolveSafeRowFieldLabel,
  resolveSafeTopLevelFieldLabel,
  type CustomizationFieldIndex,
} from './customization-field-index.lib'
import {
  formatCustomizationEmptyValue,
  formatCustomizationValue,
  formatUntitledRowTitle,
} from './format-customization-value.lib'
import type {
  ContentFormCustomizationConfig,
  DescribedCustomizationComparison,
  DescribedCustomizationEntry,
  DescribedCustomizationFieldComparison,
} from './customization.types'
import type { AnyContentFormDef } from '../forms/registry/content-form-registry'
import type { FormItem } from '@rpg/ui/form'
import { resolveFieldConfigPrimaryName } from '@rpg/ui/form'
import {
  resolveCustomizationRowTitle,
  resolveCustomizationRowTitleForOrder,
} from './resolve-customization-row-title.lib'

export type DescribeCustomizationEntryInput = {
  def: Pick<AnyContentFormDef, 'buildFields' | 'buildTabs' | 'nameField' | 'customization'>
  ctx: ContentFormCtx
  entry: OverlayChangeEntry
  identityContext?: OverlayChangeSetIdentityContext
  /** Pre-built index when describing batches (optional). */
  fieldIndex?: CustomizationFieldIndex
}

function buildIndex(
  def: DescribeCustomizationEntryInput['def'],
  ctx: ContentFormCtx,
): CustomizationFieldIndex {
  const rootFields = def.buildFields(ctx)
  const tabs = def.buildTabs?.(ctx)
  const items = collectFormItemsForIndex(rootFields, tabs, def.nameField(ctx))
  return buildCustomizationFieldIndex(items)
}

function comparisonFromValues(input: {
  seedValue: unknown
  campaignValue: unknown
  path: string
  fieldIndex: CustomizationFieldIndex
  ctx: ContentFormCtx
  customization?: ContentFormCustomizationConfig
  collectionPath?: string
  relativePath?: string
}): DescribedCustomizationComparison {
  const field = input.relativePath
    ? input.fieldIndex.arrays.get(input.collectionPath ?? '')?.rowFields.get(input.relativePath)
    : input.fieldIndex.topLevelFields.get(input.path)

  return {
    seedText: formatCustomizationValue({
      path: input.path,
      value: input.seedValue,
      field,
      ctx: input.ctx,
      customization: input.customization,
    }),
    campaignText: formatCustomizationValue({
      path: input.path,
      value: input.campaignValue,
      field,
      ctx: input.ctx,
      customization: input.customization,
    }),
  }
}

function readRowTitleValue(
  fieldChanges: readonly OverlayFieldChange[] | undefined,
): string | undefined {
  if (!fieldChanges) return undefined
  for (const candidatePath of ['name', 'title']) {
    const match = fieldChanges.find((change) => change.path === candidatePath)
    if (!match) continue
    const value = match.campaignValue ?? match.seedValue
    if (typeof value === 'string' && value.trim().length > 0) return value
  }
  return undefined
}

function readRowCaption(
  fieldChanges: readonly OverlayFieldChange[] | undefined,
  index: CustomizationFieldIndex,
  collectionPath: string,
): string | undefined {
  if (!fieldChanges) return undefined
  for (const candidatePath of ['level', 'kind', 'category']) {
    const match = fieldChanges.find((change) => change.path === candidatePath)
    if (!match) continue
    const label = resolveSafeRowFieldLabel(index, collectionPath, candidatePath)
    const value = match.campaignValue ?? match.seedValue
    if (value === null || value === undefined || value === '') continue
    const text = formatCustomizationValue({
      path: candidatePath,
      value,
      field: index.arrays.get(collectionPath)?.rowFields.get(candidatePath),
      ctx: {},
      customization: undefined,
    })
    if (text === formatCustomizationEmptyValue()) continue
    return `${label} ${text}`
  }
  return undefined
}

function describeFieldChanges(input: {
  fieldChanges: readonly OverlayFieldChange[]
  collectionPath: string
  fieldIndex: CustomizationFieldIndex
  ctx: ContentFormCtx
  customization?: ContentFormCustomizationConfig
  nestingLevel: 1 | 2
  rowReplaced?: boolean
}): DescribedCustomizationFieldComparison[] {
  const {
    fieldChanges,
    collectionPath,
    fieldIndex,
    ctx,
    customization,
    nestingLevel,
    rowReplaced,
  } = input
  const meta = fieldIndex.arrays.get(collectionPath)
  const discriminator = rowReplaced ? meta?.discriminatorPath : undefined

  const paths = fieldChanges.map((change) => change.path)
  const orderedFields = listFieldConfigsForPaths(fieldIndex, collectionPath, paths, discriminator)

  const comparisons: DescribedCustomizationFieldComparison[] = []
  const emittedRelativePaths = new Set<string>()

  const emit = (relativePath: string, change: OverlayFieldChange) => {
    if (emittedRelativePaths.has(relativePath)) return
    emittedRelativePaths.add(relativePath)
    const fieldLabel = resolveSafeRowFieldLabel(fieldIndex, collectionPath, relativePath)
    comparisons.push({
      fieldLabel,
      nestingLevel,
      comparison: comparisonFromValues({
        seedValue: change.seedValue,
        campaignValue: change.campaignValue,
        path: `${collectionPath}.${relativePath}`,
        fieldIndex,
        ctx,
        customization,
        collectionPath,
        relativePath,
      }),
    })
  }

  for (const field of orderedFields) {
    const relativePath = resolveFieldConfigPrimaryName(field)
    const change = fieldChanges.find((fc) => fc.path === relativePath)
    if (change) emit(relativePath, change)
  }

  for (const change of fieldChanges) {
    if (emittedRelativePaths.has(change.path)) {
      continue
    }
    if (change.fieldChanges && change.fieldChanges.length > 0) {
      emittedRelativePaths.add(change.path)
      const nestedLabel = resolveSafeRowFieldLabel(fieldIndex, collectionPath, change.path)
      comparisons.push({
        fieldLabel: nestedLabel,
        nestingLevel: Math.min(2, nestingLevel + 1) as 1 | 2,
        comparison: {
          seedText: '',
          campaignText: '',
        },
      })
      comparisons.push(
        ...describeFieldChanges({
          fieldChanges: change.fieldChanges,
          collectionPath,
          fieldIndex,
          ctx,
          customization,
          nestingLevel: 2,
        }),
      )
      continue
    }
    emit(change.path, change)
  }

  return comparisons.filter(
    (entry) =>
      entry.comparison.seedText !== '' ||
      entry.comparison.campaignText !== '' ||
      (entry.comparison.seedText === '' &&
        entry.comparison.campaignText === '' &&
        entry.fieldLabel),
  )
}

function describeValueEntry(
  entry: Extract<OverlayChangeEntry, { unit: 'value' }>,
  fieldIndex: CustomizationFieldIndex,
  ctx: ContentFormCtx,
  customization?: ContentFormCustomizationConfig,
): DescribedCustomizationEntry {
  const title = resolveSafeTopLevelFieldLabel(fieldIndex, entry.path)
  return {
    title,
    kind: 'changed',
    comparison: comparisonFromValues({
      seedValue: entry.seedValue,
      campaignValue: entry.campaignValue,
      path: entry.path,
      fieldIndex,
      ctx,
      customization,
    }),
  }
}

function formatOrderRowLine(
  collectionPath: string,
  rowId: string,
  index: number,
  ctx: ContentFormCtx,
  customization: ContentFormCustomizationConfig | undefined,
  collectionLabel: string,
  side: 'seed' | 'campaign',
  identityContext?: OverlayChangeSetIdentityContext,
): string {
  const custom =
    customization?.formatValue?.(`${collectionPath}.__orderRow__`, rowId, ctx) ??
    customization?.formatValue?.(collectionPath, rowId, ctx)
  const resolved =
    resolveCustomizationRowTitleForOrder({
      collectionPath,
      rowId,
      side,
      identityContext,
      ctx,
      customization,
      collectionLabel,
    }) ?? custom
  const label = resolved ?? formatUntitledRowTitle(collectionLabel)
  return `${index + 1}. ${label}`
}

function describeOrderEntry(
  entry: Extract<OverlayChangeEntry, { unit: 'order' }>,
  fieldIndex: CustomizationFieldIndex,
  ctx: ContentFormCtx,
  customization?: ContentFormCustomizationConfig,
  identityContext?: OverlayChangeSetIdentityContext,
): DescribedCustomizationEntry {
  const title = resolveSafeTopLevelFieldLabel(fieldIndex, entry.path)
  const collectionLabel = fieldIndex.arrays.get(entry.path)?.label ?? title
  const seedLines = entry.seedOrder.map((id, index) =>
    formatOrderRowLine(
      entry.path,
      id,
      index,
      ctx,
      customization,
      collectionLabel,
      'seed',
      identityContext,
    ),
  )
  const campaignLines = entry.campaignOrder.map((id, index) =>
    formatOrderRowLine(
      entry.path,
      id,
      index,
      ctx,
      customization,
      collectionLabel,
      'campaign',
      identityContext,
    ),
  )

  return {
    title,
    kind: 'changed',
    comparison: {
      seedText: seedLines.join('\n'),
      campaignText: campaignLines.join('\n'),
    },
    orderedListComparison: { seedLines, campaignLines },
  }
}

function describeRowEntry(
  entry: Extract<OverlayChangeEntry, { unit: 'row' }>,
  fieldIndex: CustomizationFieldIndex,
  ctx: ContentFormCtx,
  customization?: ContentFormCustomizationConfig,
  identityContext?: OverlayChangeSetIdentityContext,
): DescribedCustomizationEntry {
  const collectionPath = entry.path
  const collectionLabel = resolveSafeCollectionFieldLabel(fieldIndex, collectionPath)

  const identityTitle = resolveCustomizationRowTitle({
    collectionPath,
    rowId: entry.rowId,
    kind: entry.kind,
    identityContext,
    ctx,
    customization,
    collectionLabel,
  })

  if (entry.kind === 'added' || entry.kind === 'removed') {
    return {
      title: identityTitle ?? formatUntitledRowTitle(collectionLabel),
      kind: entry.kind,
    }
  }

  const explicitTitle = readRowTitleValue(entry.fieldChanges)
  const title = explicitTitle ?? identityTitle ?? formatUntitledRowTitle(collectionLabel)
  const caption = readRowCaption(entry.fieldChanges, fieldIndex, collectionPath)

  const fieldComparisons =
    entry.fieldChanges && entry.fieldChanges.length > 0
      ? describeFieldChanges({
          fieldChanges: entry.fieldChanges,
          collectionPath,
          fieldIndex,
          ctx,
          customization,
          nestingLevel: 1,
          rowReplaced: entry.rowReplaced,
        })
      : entry.rowReplaced
        ? []
        : undefined

  return {
    title,
    caption,
    kind: 'changed',
    fieldComparisons,
  }
}

export function describeCustomizationEntry(
  input: DescribeCustomizationEntryInput,
): DescribedCustomizationEntry {
  const fieldIndex = input.fieldIndex ?? buildIndex(input.def, input.ctx)
  const customization = input.def.customization
  const identityContext = input.identityContext

  if (input.entry.unit === 'value') {
    return describeValueEntry(input.entry, fieldIndex, input.ctx, customization)
  }
  if (input.entry.unit === 'order') {
    return describeOrderEntry(input.entry, fieldIndex, input.ctx, customization, identityContext)
  }
  return describeRowEntry(input.entry, fieldIndex, input.ctx, customization, identityContext)
}

/** Test helper: describe with an explicit field tree instead of a registry def. */
export function describeCustomizationEntryWithFields(input: {
  fields: FormItem[]
  entry: OverlayChangeEntry
  ctx?: ContentFormCtx
  customization?: ContentFormCustomizationConfig
  identityContext?: OverlayChangeSetIdentityContext
}): DescribedCustomizationEntry {
  const fieldIndex = buildCustomizationFieldIndex(input.fields)
  const ctx = input.ctx ?? {}
  if (input.entry.unit === 'value') {
    return describeValueEntry(input.entry, fieldIndex, ctx, input.customization)
  }
  if (input.entry.unit === 'order') {
    return describeOrderEntry(
      input.entry,
      fieldIndex,
      ctx,
      input.customization,
      input.identityContext,
    )
  }
  return describeRowEntry(input.entry, fieldIndex, ctx, input.customization, input.identityContext)
}
