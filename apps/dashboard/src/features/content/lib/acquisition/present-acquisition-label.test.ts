import { CUSTOM_CONFIGURATION_LABEL } from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import { presentAcquisitionLabel } from './present-acquisition-label'

describe('presentAcquisitionLabel', () => {
  it('uses custom configuration inside a family drill-down', () => {
    expect(
      presentAcquisitionLabel({
        familyLabel: 'Light Sensitivity',
        genericDescription: 'Choose exposure and roll targets.',
        genericSearchTerms: ['glare'],
        viewContext: 'insideDrillDown',
      }),
    ).toEqual({
      label: CUSTOM_CONFIGURATION_LABEL,
      externalLabel: 'Light Sensitivity',
      supportingDescription: 'Choose exposure and roll targets.',
      searchTerms: [CUSTOM_CONFIGURATION_LABEL, 'glare'],
    })
  })

  it('uses the family label for a zero-preset root leaf', () => {
    const presented = presentAcquisitionLabel({
      familyLabel: 'Amphibiousness',
      genericDescription: 'Configure aquatic movement.',
      viewContext: 'outsideParent',
    })
    expect(presented.label).toBe('Amphibiousness')
    expect(presented.externalLabel).toBeUndefined()
    expect(presented.searchTerms).toContain(CUSTOM_CONFIGURATION_LABEL)
    expect(presented.supportingDescription).toBe('Configure aquatic movement.')
  })
})
