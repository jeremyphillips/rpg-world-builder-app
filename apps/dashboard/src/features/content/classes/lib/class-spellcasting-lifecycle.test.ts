import { describe, expect, it } from 'vitest'

import type { SlotProgression } from '@rpg/contracts'

import type { ClassFormValues } from './class-form-fields'
import { featureToFormRow } from './class-feature-form-fields'
import { createSpellcastingFeature } from './class-spellcasting-features'
import { srdSpellcastingProgressionFixture } from './fixtures/spellcasting-progression-fixture'
import {
  findSpellcastingFeatureIndex,
  reconcileSpellcastingGrantingFeatureForSlotProgression,
  reconcileSpellcastingOnEnable,
  removeSpellcastingFromFormValues,
} from './class-spellcasting-lifecycle'

const CUSTOM_PACT: SlotProgression = {
  id: 'custom:pact-track',
  label: 'Custom pact track',
  kind: 'pact',
  extension: 'carryForward',
  recovery: { minimumRest: 'short' },
  rows: [{ level: 1, slotCount: 1, slotLevel: 1 }],
}

function spellcastingProgressionWithCustomPact() {
  const base = srdSpellcastingProgressionFixture()
  const slotProgressions = new Map(base.slotProgressions)
  slotProgressions.set(CUSTOM_PACT.id, CUSTOM_PACT)
  return { slotProgressions }
}

function baseFormValues(overrides: Partial<ClassFormValues> = {}): ClassFormValues {
  return {
    name: 'Custom Caster',
    hitDie: 8,
    primaryAbilities: ['int'],
    proficiencies: {
      savingThrows: ['int'],
      armor: { categories: [], items: [] },
      weapons: { categories: ['simple'], items: [] },
      tools: { categories: [], items: [] },
      skills: { items: [] },
    },
    features: [],
    hasSpellcasting: false,
    ...overrides,
  } as ClassFormValues
}

describe('class spellcasting lifecycle', () => {
  it('creates config and granting feature when enabling from empty state', () => {
    const next = reconcileSpellcastingOnEnable(baseFormValues({ hasSpellcasting: true }))
    expect(next.hasSpellcasting).toBe(true)
    expect(next.spellcasting?.slotProgressionId).toBe('full-caster')
    expect(findSpellcastingFeatureIndex(next.features ?? [])).toBe(0)
  })

  it('preserves existing config when grant feature is missing', () => {
    const existingConfig = {
      slotProgressionId: 'half-caster',
      ability: 'wis' as const,
      progression: {
        cantrips: { curve: { rows: [{ level: 1, count: 2 }] }, extension: 'carryForward' as const },
      },
    }
    const next = reconcileSpellcastingOnEnable(
      baseFormValues({
        hasSpellcasting: true,
        spellcasting: existingConfig,
      }),
    )
    expect(next.spellcasting).toEqual(existingConfig)
    expect(findSpellcastingFeatureIndex(next.features ?? [])).toBe(0)
  })

  it('preserves existing granting feature when config is missing', () => {
    const featureRow = featureToFormRow(
      createSpellcastingFeature({ level: 3, slotProgressionId: 'pact-magic' }),
    )
    const next = reconcileSpellcastingOnEnable(
      baseFormValues({
        hasSpellcasting: true,
        features: [featureRow],
      }),
    )
    expect(next.features).toHaveLength(1)
    expect(next.features?.[0]?.level).toBe('3')
    expect(next.spellcasting?.slotProgressionId).toBe('pact-magic')
  })

  it('does not duplicate the granting feature on repeated enable', () => {
    const featureRow = featureToFormRow(
      createSpellcastingFeature({ slotProgressionId: 'full-caster' }),
    )
    const values = baseFormValues({
      hasSpellcasting: true,
      features: [featureRow],
      spellcasting: { slotProgressionId: 'full-caster', ability: 'cha' },
    })
    const next = reconcileSpellcastingOnEnable(values)
    expect(next.features).toHaveLength(1)
  })

  it('defaults pact magic slot progression when enabling with a custom pact record', () => {
    const progression = spellcastingProgressionWithCustomPact()
    const next = reconcileSpellcastingOnEnable(
      baseFormValues({
        hasSpellcasting: true,
        spellcasting: {
          slotProgressionId: CUSTOM_PACT.id,
          ability: 'cha',
        },
      }),
      { spellcastingProgression: progression },
    )
    expect(next.spellcasting?.slotProgressionId).toBe(CUSTOM_PACT.id)
    expect(next.features?.[0]?.id).toBe('pact-magic')
  })

  it('creates a pact-magic granting feature when enabling without config but custom pact is selected later', () => {
    const progression = spellcastingProgressionWithCustomPact()
    const enabled = reconcileSpellcastingOnEnable(baseFormValues({ hasSpellcasting: true }), {
      spellcastingProgression: progression,
    })
    const withPact = reconcileSpellcastingGrantingFeatureForSlotProgression(
      {
        ...baseFormValues({
          hasSpellcasting: true,
          features: enabled.features,
          spellcasting: {
            slotProgressionId: CUSTOM_PACT.id,
            ability: 'cha',
          },
        }),
      },
      { spellcastingProgression: progression },
    )
    expect(withPact?.features?.[0]?.id).toBe('pact-magic')
  })

  it('remove helper clears config and the dedicated granting feature', () => {
    const featureRow = featureToFormRow(
      createSpellcastingFeature({ slotProgressionId: 'full-caster' }),
    )
    const next = removeSpellcastingFromFormValues(
      baseFormValues({
        hasSpellcasting: true,
        features: [featureRow],
        spellcasting: {
          slotProgressionId: 'full-caster',
          ability: 'cha',
          recommendations: [{ target: 'cantrips', spellIds: ['dancing-lights'] }],
        },
        grantsCantrips: true,
        spellSelectionModel: 'limitedRepertoire',
      }),
    )
    expect(next.hasSpellcasting).toBe(false)
    expect(next.features).toEqual([])
    expect(next.spellcasting).toBeUndefined()
    expect(next.grantsCantrips).toBe(false)
  })
})
