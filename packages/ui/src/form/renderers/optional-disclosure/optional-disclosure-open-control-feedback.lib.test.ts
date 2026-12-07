import { describe, expect, it } from 'vitest'

import { resolveOptionalDisclosureOpenControlFeedback } from './optional-disclosure-open-control-feedback.lib'

describe('resolveOptionalDisclosureOpenControlFeedback', () => {
  it('leaves feedback on the nested control when collapsed', () => {
    expect(
      resolveOptionalDisclosureOpenControlFeedback({
        open: false,
        controlId: 'field-a',
        hint: 'Helpful',
        error: 'Required',
        invalid: true,
      }),
    ).toEqual({
      disclosureHint: undefined,
      disclosureError: undefined,
      controlHint: 'Helpful',
      controlError: 'Required',
      controlInvalid: true,
      controlDescribedBy: undefined,
    })
  })

  it('hoists below-control hints and errors onto the disclosure shell when open', () => {
    const feedback = resolveOptionalDisclosureOpenControlFeedback({
      open: true,
      controlId: 'field-a',
      hint: 'Helpful',
      error: 'Required',
      invalid: true,
      hintPosition: 'below-control',
    })

    expect(feedback.disclosureHint).toBe('Helpful')
    expect(feedback.disclosureError).toBe('Required')
    expect(feedback.controlDescribedBy).toBe('field-a-error')
  })
})
