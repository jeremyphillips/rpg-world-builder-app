import { describe, expect, it } from 'vitest'

import { composeFormLeaveDirty } from './form-leave-dirty'

describe('composeFormLeaveDirty', () => {
  it('returns false when all signals are clean', () => {
    expect(
      composeFormLeaveDirty({
        bodyDirty: false,
        extraUnsavedEdits: false,
        campaignAccessDirty: false,
        subclassEdits: false,
      }),
    ).toBe(false)
  })

  it('returns true when body is dirty', () => {
    expect(composeFormLeaveDirty({ bodyDirty: true })).toBe(true)
  })

  it('returns true when subclass edits are active', () => {
    expect(composeFormLeaveDirty({ bodyDirty: false, subclassEdits: true })).toBe(true)
  })

  it('returns true when extraUnsavedEdits is set', () => {
    expect(composeFormLeaveDirty({ bodyDirty: false, extraUnsavedEdits: true })).toBe(true)
  })

  it('returns true when campaign access is dirty', () => {
    expect(composeFormLeaveDirty({ bodyDirty: false, campaignAccessDirty: true })).toBe(true)
  })
})
