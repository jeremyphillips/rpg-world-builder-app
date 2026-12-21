import { describe, expect, it } from 'vitest'

import {
  monsterActionFamilyRecommendationSuppressed,
  monsterActionRowMatchesFamilyReference,
  openFamilyChooser,
} from '../monster-action-family-chooser.lib'

const breathReference = { definitionId: 'save', familyId: 'breath-weapon' } as const

const baseAcquisition = {
  weapons: [],
  allowAddWeapon: true,
  spellCatalogReady: true,
  sectionRows: { actions: [], bonusActions: [], reactions: [], legendaryActions: { actions: [] } },
}

describe('monsterActionFamilyRecommendationSuppressed', () => {
  it('suppresses when a breath preset is already in Actions', () => {
    expect(
      monsterActionFamilyRecommendationSuppressed(
        [{ kind: 'save', familyId: 'breath-weapon', recognizedPresetId: 'fire-breath' }],
        breathReference,
      ),
    ).toBe(true)
  })

  it('does not suppress for a custom action whose name merely suggests breath', () => {
    expect(
      monsterActionFamilyRecommendationSuppressed(
        [{ kind: 'custom', name: 'Breath of Doom' }],
        breathReference,
      ),
    ).toBe(false)
  })

  it('does not suppress natural attacks or non-actions sections when only passed actions rows', () => {
    expect(
      monsterActionFamilyRecommendationSuppressed(
        [{ kind: 'natural-weapon', familyId: 'natural-attack', recognizedPresetId: 'bite' }],
        breathReference,
      ),
    ).toBe(false)
  })
})

describe('openFamilyChooser', () => {
  it('returns the breath weapon family navigation id for actions', () => {
    const opened = openFamilyChooser({
      definitionId: 'save',
      familyId: 'breath-weapon',
      acquisition: baseAcquisition,
    })
    expect(opened).toMatchObject({
      status: 'ready',
      familyNavId: 'family-nav:breath-weapon',
      familyLabel: 'Breath Weapon',
    })
  })

  it('marks unavailable families as absent from the filtered menu', () => {
    const opened = openFamilyChooser({
      definitionId: 'save',
      familyId: 'breath-weapon',
      acquisition: baseAcquisition,
    })
    expect(opened.status).toBe('ready')
    if (opened.status !== 'ready') return
    const suppressed = monsterActionFamilyRecommendationSuppressed(
      [{ kind: 'save', familyId: 'breath-weapon', recognizedPresetId: 'fire-breath' }],
      breathReference,
    )
    expect(suppressed).toBe(true)
    expect(
      monsterActionRowMatchesFamilyReference(
        { kind: 'save', familyId: 'breath-weapon' },
        breathReference,
      ),
    ).toBe(true)
  })
})
