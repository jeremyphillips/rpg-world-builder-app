import { describe, expect, it } from 'vitest'

import type { FeatureRowForm } from './class-feature-form-fields'
import { canDuplicateClassFeatureRow, countClassFeaturesByKind } from './class-feature-authoring'

const baseRow = {
  name: 'Second Wind',
  level: 1,
  grantGroups: [],
  tables: [],
  available: true,
} satisfies Omit<FeatureRowForm, 'kind' | 'id'>

describe('countClassFeaturesByKind', () => {
  it('counts only rows whose kind matches exactly', () => {
    const rows: Pick<FeatureRowForm, 'kind'>[] = [
      { kind: 'custom' },
      { kind: undefined },
      { kind: 'custom' },
    ]
    expect(countClassFeaturesByKind(rows, 'custom')).toBe(2)
  })

  it('does not treat a missing kind as custom', () => {
    expect(countClassFeaturesByKind([{ kind: undefined }], 'custom')).toBe(0)
  })
})

describe('canDuplicateClassFeatureRow', () => {
  it('returns false when kind is absent', () => {
    expect(canDuplicateClassFeatureRow({ kind: undefined })).toBe(false)
  })

  it('returns false for spellcasting and subclass-choice', () => {
    expect(canDuplicateClassFeatureRow({ kind: 'spellcasting' })).toBe(false)
    expect(canDuplicateClassFeatureRow({ kind: 'subclass-choice' })).toBe(false)
  })

  it('returns true for custom and asi', () => {
    expect(canDuplicateClassFeatureRow({ kind: 'custom' })).toBe(true)
    expect(canDuplicateClassFeatureRow({ kind: 'asi' })).toBe(true)
  })
})
