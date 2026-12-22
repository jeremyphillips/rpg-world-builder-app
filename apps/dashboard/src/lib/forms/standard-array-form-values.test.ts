import { describe, expect, it } from 'vitest'
import { DEFAULT_STANDARD_ARRAY, formatFieldMessage } from '@rpg/contracts'
import { safeParseWithFieldErrors } from '@rpg/ui/form'
import { z } from 'zod'

import { standardArrayFormFields } from './standard-array-form-fields'
import {
  parseStandardArrayFormValues,
  standardArrayDefaultFormValues,
  standardArrayFormSchema,
} from './standard-array-form-values'

describe('standardArrayFormSchema', () => {
  it('accepts the default array and coerces string inputs', () => {
    expect(standardArrayFormSchema.parse([...DEFAULT_STANDARD_ARRAY])).toEqual([
      15, 14, 13, 12, 10, 8,
    ])
    expect(standardArrayFormSchema.parse(['15', '14', '13', '12', '10', '8'])).toEqual([
      15, 14, 13, 12, 10, 8,
    ])
  })

  it('rejects out-of-range scores per standardArraySchema', () => {
    expect(standardArrayFormSchema.safeParse([15, 14, 13, 12, 10, 0]).success).toBe(false)
    expect(standardArrayFormSchema.safeParse([15, 14, 13, 12, 10, 21]).success).toBe(false)
  })

  it('shows compact range copy for scores above the character maximum', () => {
    const result = safeParseWithFieldErrors(
      z.object({ standardArray: standardArrayFormSchema }),
      { standardArray: [15, 14, 13, 12, 10, 31] },
      [standardArrayFormFields()],
    )
    expect(result.success).toBe(false)
    if (result.success) return
    const messages = result.error.issues
      .filter((issue) => issue.path.join('.') === 'standardArray.5')
      .map((issue) => formatFieldMessage(issue.message))
    expect(messages).toEqual(['Must be 1–20.'])
  })

  it('rejects arrays that are not exactly six values', () => {
    expect(standardArrayFormSchema.safeParse([15, 14, 13]).success).toBe(false)
  })
})

describe('parseStandardArrayFormValues', () => {
  it('parses through standardArrayFormSchema', () => {
    expect(parseStandardArrayFormValues(standardArrayDefaultFormValues())).toEqual([
      ...DEFAULT_STANDARD_ARRAY,
    ])
  })
})
