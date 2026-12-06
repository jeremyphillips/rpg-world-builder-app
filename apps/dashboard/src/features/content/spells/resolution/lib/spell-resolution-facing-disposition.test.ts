import { FALSE_LIFE_RESOLUTION, formatResolutionSummarySections } from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import { RESOLUTION_FORM_FIXTURES } from '../fixtures'
import { resolutionToStored } from './form/resolution-form-values'

describe('spell resolution unrestricted-library facing disposition', () => {
  it('keeps draft and published rules prose aligned for a non-damage library effect', () => {
    const stored = resolutionToStored(RESOLUTION_FORM_FIXTURES.falseLife)
    expect(stored).toBeDefined()

    const spellLevel = 1
    const draftSections = formatResolutionSummarySections(stored!, { spellLevel })
    const publishedSections = formatResolutionSummarySections(FALSE_LIFE_RESOLUTION, {
      spellLevel,
    })

    expect(draftSections).toEqual(publishedSections)
    expect(JSON.stringify(publishedSections)).toMatch(/temporary hit points/i)
  })
})
