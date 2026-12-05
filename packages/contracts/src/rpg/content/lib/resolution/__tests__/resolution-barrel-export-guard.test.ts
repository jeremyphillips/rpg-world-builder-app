import { describe, expect, it } from 'vitest'

import * as resolutionExports from '../index'

describe('shared resolution barrel export guard', () => {
  it('keeps spellResolutionSchema off the shared resolution barrel', () => {
    expect('spellResolutionSchema' in resolutionExports).toBe(false)
  })

  it('exposes envelope publish factories from the shared resolution barrel', () => {
    expect(typeof resolutionExports.buildResolutionPublishEnvelope).toBe('function')
    expect(typeof resolutionExports.attachEnvelopePublishRefines).toBe('function')
  })
})
