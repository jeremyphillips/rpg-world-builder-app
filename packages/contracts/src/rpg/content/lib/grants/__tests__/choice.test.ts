import { describe, expect, it } from 'vitest'

import {
  choiceOptionTitle,
  contentChoiceSchema,
  contentNamedChoiceSchema,
  contentPoolChoiceSchema,
} from '../choice'

describe('contentChoiceSchema', () => {
  it('accepts a pick-one option set with default choose count', () => {
    const result = contentChoiceSchema.parse({
      options: [
        { id: 'standard-equipment', label: 'Standard Equipment' },
        { id: 'starting-gold', label: 'Starting Gold' },
      ],
    })

    expect(result.choose).toBe(1)
    expect(result.options).toHaveLength(2)
  })

  it('accepts an explicit choose count for multi-select pools', () => {
    expect(
      contentChoiceSchema.parse({
        choose: 2,
        options: [
          { id: 'a', label: 'Option A' },
          { id: 'b', label: 'Option B' },
          { id: 'c', label: 'Option C' },
        ],
      }).choose,
    ).toBe(2)
  })

  it('requires at least one option', () => {
    expect(contentChoiceSchema.safeParse({ options: [] }).success).toBe(false)
  })
})

describe('contentNamedChoiceSchema', () => {
  it('extends content choice with group metadata and default choose count', () => {
    const result = contentNamedChoiceSchema.parse({
      id: 'elven-lineage',
      name: 'Elven Lineage',
      description: '<p>Pick a lineage.</p>',
      options: [{ id: 'drow', label: 'Drow' }],
    })

    expect(result.choose).toBe(1)
    expect(result.name).toBe('Elven Lineage')
  })
})

describe('contentPoolChoiceSchema', () => {
  it('defaults choose to 1', () => {
    expect(contentPoolChoiceSchema.parse({ label: 'Musical Instrument' }).choose).toBe(1)
  })

  it('accepts optional label and description for builder-facing pool picks', () => {
    expect(
      contentPoolChoiceSchema.parse({
        choose: 2,
        label: 'Languages',
        description: '<p>Pick from the standard table.</p>',
      }),
    ).toEqual({
      choose: 2,
      label: 'Languages',
      description: '<p>Pick from the standard table.</p>',
    })
  })
})

describe('choiceOptionTitle', () => {
  it('prefers label over name for package-style options', () => {
    expect(
      choiceOptionTitle({ id: 'standard-equipment', label: 'Standard Equipment', name: 'Ignored' }),
    ).toBe('Standard Equipment')
  })

  it('falls back to name for trait-style options', () => {
    expect(choiceOptionTitle({ id: 'drow', name: 'Drow' })).toBe('Drow')
  })
})
