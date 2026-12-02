import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import {
  BANNED_FIELD_LABEL_VARIANT_OUTPUT_PATTERNS,
  BANNED_FIELD_SUPPORTING_TYPOGRAPHY_OUTPUT_PATTERNS,
  collectFieldHintTypographyOutputs,
  collectFieldLabelVariantOutputs,
  collectFieldSupportingTypographyOutputs,
  findBannedClassTokens,
  findUnownedFieldHintTypographyTokens,
  findUnownedFieldLabelVariantTokens,
  findUnownedFieldSupportingTypographyTokens,
  resolveOptionalDisclosureSupportingLineClass,
} from './field-typography-variants-output.lib'

const here = dirname(fileURLToPath(import.meta.url))
const fieldVariantsSource = readFileSync(join(here, '../components/ui/field.variants.ts'), 'utf8')
const inheritedLineSource = readFileSync(
  join(here, '../components/ui/optional-disclosure-inherited-line.client.tsx'),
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

  it('emits owned hint typography classes only', () => {
    const failures: string[] = []
    for (const output of collectFieldHintTypographyOutputs()) {
      const unowned = findUnownedFieldHintTypographyTokens(output)
      if (unowned.length > 0) {
        failures.push(`${output}: ${unowned.join(',')}`)
      }
    }
    expect(failures).toEqual([])
  })

  it('keeps raw tone utilities out of supporting typography output', () => {
    const failures: string[] = []
    for (const output of collectFieldSupportingTypographyOutputs()) {
      const banned = findBannedClassTokens(
        output,
        BANNED_FIELD_SUPPORTING_TYPOGRAPHY_OUTPUT_PATTERNS,
      )
      const unowned = findUnownedFieldSupportingTypographyTokens(output)
      if (banned.length > 0 || unowned.length > 0) {
        failures.push(`${output}: banned=${banned.join(',')} unowned=${unowned.join(',')}`)
      }
    }
    expect(failures).toEqual([])
  })

  it('keeps optional disclosure supporting line on owned block + typography', () => {
    for (const size of ['sm', 'md', 'lg'] as const) {
      const output = resolveOptionalDisclosureSupportingLineClass(size)
      expect(output).toMatch(/^ui-field-supporting text-style-field-supporting/)
      expect(
        findBannedClassTokens(output, BANNED_FIELD_SUPPORTING_TYPOGRAPHY_OUTPUT_PATTERNS),
      ).toEqual([])
    }
    expect(inheritedLineSource).toContain('ui-field-supporting__leading')
    expect(inheritedLineSource).toContain('ui-field-supporting__value')
    expect(inheritedLineSource).not.toContain('text-muted-foreground')
    expect(inheritedLineSource).not.toContain('text-foreground')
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

  it('does not reintroduce raw tone utilities in supporting typography CVA maps', () => {
    const supportingBlock = fieldVariantsSource.slice(
      fieldVariantsSource.indexOf('export const fieldSupportingTypographyVariants'),
      fieldVariantsSource.indexOf('export type FieldArrayItemLayoutVariant'),
    )
    expect(supportingBlock).not.toContain('text-muted-foreground')
    expect(supportingBlock).not.toContain('text-foreground')
  })
})
