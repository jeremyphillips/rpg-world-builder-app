import { createElement } from 'react'
import type { ArrayResolveFieldsFn } from '@rpg/ui/form'
import {
  resolveClassFeatureName,
  subclassChoiceFeatureLabel,
  type ClassBodyFeature,
  type ClassFeature,
  type ClassFeatureKind,
} from '@rpg/contracts'
import { normalizeRichTextHtml } from '@rpg/ui'
import {
  collectRowVariantTopologyFields,
  type ArrayRowVariantTopology,
  type FormItem,
} from '@rpg/ui/form'

import {
  appendGrantCountSummaryPart,
  formatCharacterLevelSummaryPart,
  joinFormArrayItemSummaryParts,
} from '../../../../lib/forms/array-item-summary'
import { persistedGrantGroupField } from '../../lib/forms/grants/persisted-grant-fields'
export {
  createFeatureRowDraftFormSchema,
  createFeatureRowFormSchema,
  createSubclassFeatureRowFormSchema,
  type FeatureRowForm,
  type SubclassFeatureRowForm,
} from './class-feature-row-form-schema'
import type {
  FeatureRowForm,
  FeatureRowParsedForm,
  FeatureRowRawForm,
  SubclassFeatureRowRawForm,
} from './class-feature-row-form-schema'
import { parseFeatureRowForm, parseSubclassFeatureRowForm } from './class-feature-row-form-schema'
import { applyStableIdsForUpdate } from '../../lib/forms/registry/content-form-key-helpers'
import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import type { MasterDetailItemFieldSections } from '../../lib/master-detail/detail-body/master-detail-item-field-sections.types'
import { FeatureTablesField } from '../components/features/feature-tables-field'
import { effectiveMaxFromCtx } from '../../lib/form-options/content-campaign-rules'
import { getLevelFieldOptions, levelSelectDigits } from '../../lib/form-options/level-field-options'

export function featureItemTitle(
  row: Pick<FeatureRowForm, 'name' | 'kind'> | undefined,
  className?: string,
): string {
  if (!row) return ''
  const name = typeof row.name === 'string' ? row.name.trim() : ''
  if (row.kind === 'subclass-choice') {
    return resolveClassFeatureName({ kind: row.kind, name }, className ?? '')
  }
  return name
}

export function featureItemEyebrow(
  row: { level?: number | string } | undefined,
): string | undefined {
  return formatCharacterLevelSummaryPart(row?.level)
}

export function formatFeatureRowSummary(
  row: Pick<FeatureRowForm, 'name' | 'level' | 'grantGroups'>,
): string {
  const parts: string[] = []

  const levelPart = formatCharacterLevelSummaryPart(row.level)
  if (levelPart) parts.push(levelPart)

  appendGrantCountSummaryPart(
    parts,
    row.grantGroups?.reduce((count, group) => count + group.grants.length, 0) ?? 0,
  )

  return joinFormArrayItemSummaryParts(parts)
}

type FeatureFieldOptions = { defaultFeatureLevel?: number }

function featureLevelSelectField(
  ctx: ContentFormCtx,
  options?: FeatureFieldOptions,
): Extract<FormItem, { type: 'select' }> {
  const levelOptions = getLevelFieldOptions(ctx)
  const levelDigits = levelSelectDigits(ctx)
  return {
    type: 'select',
    name: 'level',
    label: 'Level',
    options: levelOptions,
    required: true,
    digits: levelDigits,
    width: 'auto',
    ...(options?.defaultFeatureLevel !== undefined
      ? { defaultValue: String(options.defaultFeatureLevel) }
      : {}),
  }
}

function featureLevelRow(ctx: ContentFormCtx, options?: FeatureFieldOptions): FormItem {
  return {
    kind: 'row',
    fields: [featureLevelSelectField(ctx, options)],
  }
}

function featureLevelAndNameRow(ctx: ContentFormCtx, options?: FeatureFieldOptions): FormItem {
  return {
    kind: 'row',
    fields: [
      featureLevelSelectField(ctx, options),
      { type: 'text', name: 'name', label: 'Name', required: true },
    ],
  }
}

function customFeatureGrantFields(ctx: ContentFormCtx): FormItem[] {
  return [persistedGrantGroupField(ctx)]
}

function classFeatureCustomFieldSections(
  ctx: ContentFormCtx,
  options?: FeatureFieldOptions,
): MasterDetailItemFieldSections {
  return {
    leading: [featureLevelRow(ctx, options)],
    primary: [
      {
        type: 'richtext',
        name: 'description',
        label: 'Description',
        linkable: true,
        internalLinkOptions: ctx.options?.richTextInternalLinkOptions,
        contentTypeOptions: ctx.options?.richTextContentTypeOptions,
      },
      ...customFeatureGrantFields(ctx),
      {
        kind: 'slot',
        composition: 'content',
        name: 'tables',
        boundNames: ['tables'],
        render: () => createElement(FeatureTablesField, { formCtx: ctx }),
      },
    ],
  }
}

function classFeatureAsiFieldSections(
  ctx: ContentFormCtx,
  options?: FeatureFieldOptions,
): MasterDetailItemFieldSections {
  return {
    leading: [featureLevelRow(ctx, options)],
    primary: [
      {
        type: 'richtext',
        name: 'description',
        label: 'Description',
        linkable: true,
        internalLinkOptions: ctx.options?.richTextInternalLinkOptions,
        contentTypeOptions: ctx.options?.richTextContentTypeOptions,
      },
    ],
  }
}

function classFeatureSpellcastingFieldSections(
  ctx: ContentFormCtx,
  options?: FeatureFieldOptions,
): MasterDetailItemFieldSections {
  return {
    leading: [featureLevelRow(ctx, options)],
    primary: [
      {
        type: 'richtext',
        name: 'intro',
        label: 'Introduction',
        hint: 'Optional introductory text shown before the generated rules.',
        linkable: true,
        internalLinkOptions: ctx.options?.richTextInternalLinkOptions,
        contentTypeOptions: ctx.options?.richTextContentTypeOptions,
      },
    ],
  }
}

function classFeatureSubclassChoiceFieldSections(
  ctx: ContentFormCtx,
  options?: FeatureFieldOptions,
): MasterDetailItemFieldSections {
  return {
    leading: [featureLevelRow(ctx, options)],
    primary: [],
  }
}

const CLASS_FEATURE_KIND_FIELD_SECTIONS = {
  custom: classFeatureCustomFieldSections,
  asi: classFeatureAsiFieldSections,
  spellcasting: classFeatureSpellcastingFieldSections,
  'subclass-choice': classFeatureSubclassChoiceFieldSections,
} as const satisfies Record<
  ClassFeatureKind,
  (ctx: ContentFormCtx, options?: FeatureFieldOptions) => MasterDetailItemFieldSections
>

function classFeatureMalformedFieldSections(
  ctx: ContentFormCtx,
  options?: FeatureFieldOptions,
): MasterDetailItemFieldSections {
  return {
    leading: [featureLevelRow(ctx, options)],
    primary: [
      {
        type: 'text',
        name: 'name',
        label: 'Name',
        required: true,
      },
      {
        type: 'select',
        name: 'kind',
        label: 'Kind',
        options: [
          { value: 'custom', label: 'Custom' },
          { value: 'asi', label: 'ASI' },
          { value: 'spellcasting', label: 'Spellcasting' },
          { value: 'subclass-choice', label: subclassChoiceFeatureLabel() },
        ],
        required: true,
      },
    ],
  }
}

export function resolveClassFeatureFieldSections(
  row: Pick<FeatureRowForm, 'kind'> | undefined,
  ctx: ContentFormCtx,
  options?: FeatureFieldOptions,
): MasterDetailItemFieldSections {
  if (!row?.kind) {
    return classFeatureMalformedFieldSections(ctx, options)
  }
  return CLASS_FEATURE_KIND_FIELD_SECTIONS[row.kind](ctx, options)
}

export function buildClassFeatureRowVariantTopology(
  ctx: ContentFormCtx,
  options?: FeatureFieldOptions,
): ArrayRowVariantTopology {
  const variants = {
    custom: resolveClassFeatureItemFields({ kind: 'custom' }, ctx, options),
    asi: resolveClassFeatureItemFields({ kind: 'asi' }, ctx, options),
    spellcasting: resolveClassFeatureItemFields({ kind: 'spellcasting' }, ctx, options),
    'subclass-choice': resolveClassFeatureItemFields({ kind: 'subclass-choice' }, ctx, options),
  } satisfies Record<ClassFeatureKind, FormItem[]>

  return {
    shared: [{ type: 'text', name: 'name', label: 'Name', required: true }],
    variants,
    fallback: resolveClassFeatureItemFields(undefined, ctx, options),
  }
}

export function resolveClassFeatureItemFields(
  row: Pick<FeatureRowForm, 'kind'> | undefined,
  ctx: ContentFormCtx,
  options?: FeatureFieldOptions,
): FormItem[] {
  const { leading, primary } = resolveClassFeatureFieldSections(row, ctx, options)
  return [...(leading ?? []), ...primary]
}

export function classFeatureRowResolveFields(
  ctx: ContentFormCtx,
  options?: FeatureFieldOptions,
): ArrayResolveFieldsFn {
  return (row) => resolveClassFeatureItemFields(row as FeatureRowForm | undefined, ctx, options)
}

/** Subclass collapsible arrays keep `name` on the item header via `primaryField`. */
export function subclassFeatureItemFields(
  ctx: ContentFormCtx,
  options?: FeatureFieldOptions,
): FormItem[] {
  return [
    featureLevelAndNameRow(ctx, options),
    {
      type: 'richtext',
      name: 'description',
      label: 'Description',
      linkable: true,
      internalLinkOptions: ctx.options?.richTextInternalLinkOptions,
      contentTypeOptions: ctx.options?.richTextContentTypeOptions,
    },
    ...customFeatureGrantFields(ctx),
  ]
}

/** Union of declared row variants for validation wiring and empty-row templates. */
export function classFeatureItemFields(
  ctx: ContentFormCtx,
  options?: FeatureFieldOptions,
): FormItem[] {
  return collectRowVariantTopologyFields(buildClassFeatureRowVariantTopology(ctx, options))
}

function optionalRichTextField(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const normalized = normalizeRichTextHtml(value)
  return normalized || undefined
}

export function featureToFormRow(feature: ClassFeature | ClassBodyFeature): FeatureRowForm {
  const grantGroups = feature.kind === 'custom' ? (feature.grantGroups ?? []) : []
  const available = 'available' in feature && feature.available === false ? false : true
  const tables = feature.kind === 'custom' && feature.tables?.length ? [...feature.tables] : []

  return {
    id: feature.id,
    kind: feature.kind,
    name: resolveClassFeatureName(feature, ''),
    intro: feature.kind === 'spellcasting' ? feature.intro : undefined,
    description:
      feature.kind === 'custom' || feature.kind === 'asi' ? feature.description : undefined,
    level: String(feature.level),
    grantGroups,
    tables,
    available,
  }
}

function subclassChoiceFeatureFromFormRow(
  row: FeatureRowParsedForm & { id: string },
  options?: { className?: string },
): ClassBodyFeature {
  const displayName = resolveClassFeatureName(
    { kind: 'subclass-choice', name: row.name },
    options?.className ?? '',
  )
  const name = displayName === subclassChoiceFeatureLabel() ? undefined : displayName

  return {
    kind: 'subclass-choice',
    id: row.id,
    ...(name ? { name } : {}),
    level: row.level,
    ...(row.available === false ? { available: false } : {}),
  }
}

function asiFeatureFromFormRow(row: FeatureRowParsedForm & { id: string }): ClassBodyFeature {
  return {
    kind: 'asi',
    id: row.id,
    name: row.name,
    description: row.description || undefined,
    level: row.level,
    ...(row.available === false ? { available: false } : {}),
  }
}

function spellcastingFeatureFromFormRow(
  row: FeatureRowParsedForm & { id: string },
): ClassBodyFeature {
  return {
    kind: 'spellcasting',
    id: row.id,
    name: row.name,
    intro: optionalRichTextField(row.intro),
    level: row.level,
    ...(row.available === false ? { available: false } : {}),
  }
}

function customFeatureFromFormRow(
  row: FeatureRowParsedForm & { id: string },
  grantGroups: FeatureRowParsedForm['grantGroups'],
): ClassBodyFeature {
  const tables = row.tables?.length ? row.tables : undefined

  return {
    kind: 'custom',
    id: row.id,
    name: row.name,
    ...(row.description ? { description: row.description } : {}),
    level: row.level,
    ...(grantGroups.length ? { grantGroups } : {}),
    ...(tables ? { tables } : {}),
    ...(row.available === false ? { available: false } : {}),
  }
}

export function featureFromFormRow(
  row: FeatureRowRawForm & { id: string },
  options?: { className?: string; maxLevel?: number },
): ClassBodyFeature {
  const parsed = parseFeatureRowForm(row, options?.maxLevel)
  const grantGroups = parsed.grantGroups
  const kind = parsed.kind ?? 'custom'

  switch (kind) {
    case 'subclass-choice':
      return subclassChoiceFeatureFromFormRow(parsed, options)
    case 'asi':
      return asiFeatureFromFormRow(parsed)
    case 'spellcasting':
      return spellcastingFeatureFromFormRow(parsed)
    case 'custom':
      return customFeatureFromFormRow(parsed, grantGroups)
    default: {
      const unhandled: never = kind
      throw new Error(`Unhandled class feature kind: ${String(unhandled)}`)
    }
  }
}

/** Subclass feature rows omit campaign availability — use for subclass form save. */
export function subclassFeatureFromFormRow(
  row: SubclassFeatureRowRawForm & { id: string },
): ClassFeature {
  const parsed = parseSubclassFeatureRowForm(row)
  const grantGroups = parsed.grantGroups
  return {
    kind: 'custom',
    id: parsed.id,
    name: parsed.name,
    description: parsed.description || undefined,
    level: parsed.level,
    ...(grantGroups.length ? { grantGroups } : {}),
  }
}

export function subclassFeaturesFromFormValues(
  rows: SubclassFeatureRowRawForm[],
  existing?: readonly ClassFeature[],
  _maxLevel?: number,
): ClassFeature[] {
  return applyStableIdsForUpdate(rows, existing).map((row) => subclassFeatureFromFormRow(row))
}

export function featuresFromFormValues(
  rows: FeatureRowRawForm[],
  existing?: readonly ClassBodyFeature[],
  options?: { className?: string },
  maxLevel?: number,
): ClassBodyFeature[] {
  return applyStableIdsForUpdate(rows, existing).map((row) =>
    featureFromFormRow(row, { ...options, maxLevel }),
  )
}
export function maxLevelFromCtx(ctx: ContentFormCtx): number {
  return effectiveMaxFromCtx(ctx)
}
