import { describe, expect, it } from 'vitest'

import { formRhythmStackLayoutClassName } from './form-rhythm-stack-classname.lib'

describe('formRhythmStackLayoutClassName', () => {
  it('strips vertical rhythm overrides while keeping layout chrome', () => {
    expect(formRhythmStackLayoutClassName('min-w-0 gap-4 space-y-2 mt-3')).toBe('min-w-0')
  })

  it('returns undefined when only rhythm utilities were provided', () => {
    expect(formRhythmStackLayoutClassName('gap-6')).toBeUndefined()
  })
})
