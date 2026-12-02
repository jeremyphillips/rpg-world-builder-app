import { describe, expect, it } from 'vitest'

import { resolveOptionalDisclosureHoistedFeedback } from './optional-disclosure-open-feedback.lib'

describe('resolveOptionalDisclosureHoistedFeedback', () => {
  it('returns empty when not hoisting', () => {
    expect(
      resolveOptionalDisclosureHoistedFeedback({
        hoist: false,
        hint: 'Helper',
        error: 'Bad',
      }),
    ).toEqual({})
  })

  it('hoists validation error first', () => {
    expect(
      resolveOptionalDisclosureHoistedFeedback({
        hoist: true,
        hint: 'Helper',
        error: 'Bad',
        hintPosition: 'below-control',
      }),
    ).toEqual({ error: 'Bad' })
  })

  it('hoists below-control hint when no error', () => {
    expect(
      resolveOptionalDisclosureHoistedFeedback({
        hoist: true,
        hint: 'Helper',
        hintPosition: 'below-control',
      }),
    ).toEqual({ hint: 'Helper' })
  })

  it('does not hoist below-label hints', () => {
    expect(
      resolveOptionalDisclosureHoistedFeedback({
        hoist: true,
        hint: 'Helper',
        hintPosition: 'below-label',
      }),
    ).toEqual({})
  })
})
