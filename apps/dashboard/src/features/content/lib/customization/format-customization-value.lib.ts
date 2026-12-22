import { effectiveBodyRowAvailable, singularizeLabel } from '@rpg/contracts'
import type { FieldConfig } from '@rpg/ui/form'
import { looksLikeRichTextHtml, PREVIEW_RAIL_EMPTY_TEXT } from '@rpg/ui'

import { resolveVocabularyAvailabilitySummary } from '@/lib/campaign-availability/availability-status-summary.lib'

import { isBodyRowAvailabilityFieldPath } from './customization-field-index.lib'
import { formatContentReferenceUnavailable } from '../content-type-labels'
import { spellReferencePresentationFromCtx } from '../form-options/content-field-option.lib'
import type { ContentFormCtx } from '../forms/registry/content-form-registry'
import { plainTextFromStoredContent } from '../plain-text-from-stored-content.lib'
import type { ContentFormCustomizationConfig } from './customization.types'

const RICH_TEXT_EXCERPT_MAX_LINES = 4

function isEmptyValue(value: unknown): boolean {
  if (value === null || value === undefined) return true
  if (typeof value === 'string' && value.trim() === '') return true
  if (Array.isArray(value) && value.length === 0) return true
  return false
}

export function formatCustomizationEmptyValue(): string {
  return PREVIEW_RAIL_EMPTY_TEXT
}

function formatBodyRowAvailabilityValue(value: unknown): string {
  const status = resolveVocabularyAvailabilitySummary(effectiveBodyRowAvailable(value)).status
  return status?.label ?? formatCustomizationEmptyValue()
}

function formatScalar(value: unknown): string {
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (value === null || value === undefined) return formatCustomizationEmptyValue()
  return String(value)
}

function shouldFormatAsRichText(field: FieldConfig | undefined, value: unknown): value is string {
  if (typeof value !== 'string') return false
  if (field?.type === 'richtext' || field?.type === 'markdown') return true
  return looksLikeRichTextHtml(value)
}

function formatRichTextValue(value: string): string {
  const plain = plainTextFromStoredContent(value, { maxLines: RICH_TEXT_EXCERPT_MAX_LINES })
  if (isEmptyValue(plain)) return formatCustomizationEmptyValue()
  return plain
}

function resolveSelectLabel(field: FieldConfig, value: unknown): string | undefined {
  if (field.type !== 'select' && field.type !== 'radio' && field.type !== 'segmentedControl') {
    return undefined
  }
  const options = field.options ?? []
  const match = options.find((option) => 'value' in option && option.value === value)
  return match && 'label' in match ? match.label : undefined
}

function isChoiceReferenceField(field: FieldConfig): field is FieldConfig & {
  options?: { value: string; label: string }[]
  resolveOptionLabel?: (value: string) => string | undefined
  contentTypeKey?: Parameters<typeof formatContentReferenceUnavailable>[0]
} {
  return field.type === 'combobox' || field.type === 'chips' || field.type === 'chooseFromChips'
}

function resolveChoiceOptionLabel(field: FieldConfig, value: string): string | undefined {
  if (!isChoiceReferenceField(field)) return undefined
  const match = field.options?.find((option) => option.value === value)
  if (match) return match.label
  return field.resolveOptionLabel?.(value)
}

function formatSpellReferenceLabelFromCtx(
  path: string,
  field: FieldConfig,
  value: string,
  ctx: ContentFormCtx,
): string | undefined {
  if (!('name' in field) || (field.name !== 'spellIds' && !path.includes('spellIds'))) {
    return undefined
  }
  return spellReferencePresentationFromCtx(ctx).displayName(value)
}

function isCatalogReferenceField(
  field: FieldConfig & {
    contentTypeKey?: Parameters<typeof formatContentReferenceUnavailable>[0]
    resolveOptionLabel?: (value: string) => string | undefined
  },
  path: string,
): boolean {
  return Boolean(field.contentTypeKey || field.resolveOptionLabel || path.includes('spellIds'))
}

function formatUnresolvedReferenceLabel(
  field: FieldConfig,
  value: string,
  path: string,
  ctx: ContentFormCtx,
): string | undefined {
  if (!isChoiceReferenceField(field)) return undefined

  if (field.contentTypeKey) {
    return formatCustomizationReferenceUnavailable(field.contentTypeKey)
  }

  return formatSpellReferenceLabelFromCtx(path, field, value, ctx)
}

function formatStringCatalogReference(
  field: FieldConfig | undefined,
  value: string,
  path: string,
  ctx: ContentFormCtx,
): string {
  if (!field) return formatScalar(value)

  const selectLabel = resolveSelectLabel(field, value)
  if (selectLabel != null) return selectLabel

  if (isChoiceReferenceField(field)) {
    const resolved = resolveChoiceOptionLabel(field, value)
    if (resolved !== undefined) return resolved

    if (isCatalogReferenceField(field, path)) {
      const unavailable = formatUnresolvedReferenceLabel(field, value, path, ctx)
      if (unavailable !== undefined) return unavailable
    }
  }

  return formatScalar(value)
}

function formatFieldValue(
  field: FieldConfig | undefined,
  value: unknown,
  path: string,
  ctx: ContentFormCtx,
  customization: ContentFormCustomizationConfig | undefined,
): string {
  if (isEmptyValue(value)) return formatCustomizationEmptyValue()

  const custom = customization?.formatValue?.(path, value, ctx)
  if (custom != null) return custom

  if (shouldFormatAsRichText(field, value)) {
    return formatRichTextValue(value)
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return formatCustomizationEmptyValue()
    const parts = value.map((entry) => {
      if (typeof entry === 'string' && field) {
        return formatStringCatalogReference(field, entry, path, ctx)
      }
      if (field) {
        const selectLabel = resolveSelectLabel(field, entry)
        if (selectLabel != null) return selectLabel
      }
      return formatScalar(entry)
    })
    return parts.join(', ')
  }

  if (typeof value === 'object') {
    return formatCustomizationEmptyValue()
  }

  if (typeof value === 'string' && field) {
    return formatStringCatalogReference(field, value, path, ctx)
  }

  return formatScalar(value)
}

export function formatCustomizationValue(input: {
  path: string
  value: unknown
  field: FieldConfig | undefined
  ctx: ContentFormCtx
  customization?: ContentFormCustomizationConfig
}): string {
  if (isBodyRowAvailabilityFieldPath(input.path)) {
    return formatBodyRowAvailabilityValue(input.value)
  }
  return formatFieldValue(input.field, input.value, input.path, input.ctx, input.customization)
}

export function formatCustomizationReferenceUnavailable(
  contentTypeKey: Parameters<typeof formatContentReferenceUnavailable>[0],
): string {
  return formatContentReferenceUnavailable(contentTypeKey)
}

export function formatUntitledRowTitle(collectionFieldLabel: string): string {
  return `Untitled ${singularizeLabel(collectionFieldLabel)}`
}
