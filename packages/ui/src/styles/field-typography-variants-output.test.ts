import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import {
  BANNED_FIELD_LABEL_VARIANT_OUTPUT_PATTERNS,
  BANNED_FIELD_SUMMARY_TYPOGRAPHY_OUTPUT_PATTERNS,
  collectFieldHintPresentationOutputs,
  collectFieldLabelVariantOutputs,
  findBannedClassTokens,
  findUnownedFieldHintPresentationTokens,
  findUnownedFieldLabelVariantTokens,
  findUnownedFieldSummaryTokens,
  resolveOptionalDisclosureSupportingLineClass,
} from './field-typography-variants-output.lib'

const here = dirname(fileURLToPath(import.meta.url))
const fieldVariantsSource = readFileSync(
  join(here, '../components/field/anatomy/field.variants.ts'),
  'utf8',
)
const inheritedLineSource = readFileSync(
  join(here, '../components/field/anatomy/optional-disclosure-inherited-line.client.tsx'),
  'utf8',
)
const derivedMetaSource = readFileSync(
  join(here, '../components/field/anatomy/field-derived-meta.client.tsx'),
  'utf8',
)

describe('field typography variant outputs', () => {
  it('keeps layout utilities out of fieldLabelVariants output', () => {
    const failures: string[] = []
    for (const output of collectFieldLabelVariantOutputs()) {
      const banned = findBannedClassTokens(output, BANNED_FIELD_LABEL_VARIANT_OUTPUT_PATTERNS)
      const unowned = findUnownedFieldLabelVariantTokens(output)
      if (banned.length > 0 || unowned.length > 0) {
        failures.push(`${output}: banned=${banned.join(',')} unowned=${unowned.join(',')}`)
      }
    }
    expect(failures).toEqual([])
  })

  it('emits owned hint presentation classes only', () => {
    const failures: string[] = []
    for (const output of collectFieldHintPresentationOutputs()) {
      const unowned = findUnownedFieldHintPresentationTokens(output)
      if (unowned.length > 0) {
        failures.push(`${output}: ${unowned.join(',')}`)
      }
    }
    expect(failures).toEqual([])
  })

  it('keeps optional disclosure summary line on owned block only', () => {
    for (const size of ['sm', 'md', 'lg'] as const) {
      const output = resolveOptionalDisclosureSupportingLineClass(size)
      expect(output).toBe('ui-field-summary')
      expect(findUnownedFieldSummaryTokens(output)).toEqual([])
      expect(
        findBannedClassTokens(output, BANNED_FIELD_SUMMARY_TYPOGRAPHY_OUTPUT_PATTERNS),
      ).toEqual([])
    }
    expect(inheritedLineSource).toContain('ui-field-summary__leading')
    expect(inheritedLineSource).toContain('ui-field-summary__value')
    expect(inheritedLineSource).not.toContain('text-muted-foreground')
    expect(inheritedLineSource).not.toContain('text-foreground')
  })

  it('keeps derived meta anatomy on owned ui-field-derived-meta classes', () => {
    expect(derivedMetaSource).toContain('ui-field-derived-meta')
    expect(derivedMetaSource).toContain('ui-field-derived-meta__label')
    expect(derivedMetaSource).toContain('ui-field-derived-meta__value')
    expect(derivedMetaSource).not.toContain('text-fine-sm')
    expect(derivedMetaSource).not.toContain('text-foreground')
    expect(derivedMetaSource).not.toContain('font-body-emphasis')
    expect(derivedMetaSource).not.toContain('text-muted-foreground')
  })

  it('does not reintroduce banned layout tokens in fieldLabelVariants CVA maps', () => {
    const labelBlock = fieldVariantsSource.slice(
      fieldVariantsSource.indexOf('export const fieldLabelVariants'),
      fieldVariantsSource.indexOf('export const fieldHintPresentationVariants'),
    )
    expect(labelBlock).not.toMatch(/\bflex\b/)
    expect(labelBlock).not.toMatch(/\bmin-h-/)
    expect(labelBlock).not.toMatch(/\bgap-/)
  })

  it('does not reintroduce text-style-field copy utilities in variant maps', () => {
    expect(fieldVariantsSource).not.toMatch(/text-style-field-label/)
    expect(fieldVariantsSource).not.toMatch(/text-style-field-hint/)
    expect(fieldVariantsSource).not.toMatch(/text-style-field-supporting/)
    expect(fieldVariantsSource).not.toMatch(/text-style-field-error/)
    expect(fieldVariantsSource).not.toMatch(/text-style-field-legend/)
  })
})
