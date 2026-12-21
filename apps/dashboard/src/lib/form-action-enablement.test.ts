import { describe, expect, it } from 'vitest'

import { resolveFormActionEnablement } from './form-action-enablement'

describe('resolveFormActionEnablement', () => {
  it('keeps create submit enabled unless pending or read-only', () => {
    expect(
      resolveFormActionEnablement({
        mode: 'create',
        pending: false,
        hasUnsavedEdits: true,
      }),
    ).toEqual({
      submitDisabled: false,
      discardDisabled: false,
      hasUnsavedEdits: false,
    })
  })

  it('disables create submit while pending', () => {
    expect(
      resolveFormActionEnablement({
        mode: 'create',
        pending: true,
        hasUnsavedEdits: false,
      }),
    ).toMatchObject({ submitDisabled: true, discardDisabled: true })
  })

  it('disables create submit when read-only', () => {
    expect(
      resolveFormActionEnablement({
        mode: 'create',
        pending: false,
        readOnly: true,
        hasUnsavedEdits: false,
      }),
    ).toMatchObject({ submitDisabled: true })
  })

  it('disables edit actions until unsaved', () => {
    expect(
      resolveFormActionEnablement({
        mode: 'edit',
        pending: false,
        hasUnsavedEdits: false,
      }),
    ).toEqual({
      submitDisabled: true,
      discardDisabled: true,
      hasUnsavedEdits: false,
    })

    expect(
      resolveFormActionEnablement({
        mode: 'edit',
        pending: false,
        hasUnsavedEdits: true,
      }),
    ).toEqual({
      submitDisabled: false,
      discardDisabled: false,
      hasUnsavedEdits: true,
    })
  })
})
