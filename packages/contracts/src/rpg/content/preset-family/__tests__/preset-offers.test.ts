import { describe, expect, it } from 'vitest'

import { getRegisteredFlatPresetSelection, getPresetFamilyOffer } from '../preset-offers'
import { getPresetFamily, listRegisteredDefinitions } from '../mechanical-definition-registry'
import { monsterActionDraftSchema } from '../../monster/action/section-tuples'
import { monsterSectionAllowsPreset } from '../../monster/sections/action-section-eligibility'
import { monsterTraitDraftSchema } from '../../monster/traits'
import { templateContentTraitSchema } from '../../creature/traits/assignment/schema'
import { getDirectCreatureTraitOffer } from '../../creature/traits/assignment/acquisition'

describe('getPresetFamily', () => {
  it('returns acquisition metadata for a registered family', () => {
    const registration = getPresetFamily('monster-action', 'natural-weapon', 'natural-attack')
    expect(registration?.generic.description).toBe('Configure reach and damage.')
    expect(registration?.presets.find((row) => row.id === 'bite')?.description).toBe(
      'Bite a target for piercing damage.',
    )
  })
})

describe('getPresetFamilyOffer', () => {
  it('resolves production families by owning definition and namespace', () => {
    const naturalAttack = getPresetFamilyOffer('monster-action', 'natural-weapon', 'natural-attack')
    expect(naturalAttack?.id).toBe('natural-attack')
    expect(naturalAttack?.preset('bite').payload.recognizedPresetId).toBe('bite')

    const damageAura = getPresetFamilyOffer('creature-trait', 'damage-aura', 'damage-aura')
    expect(damageAura?.id).toBe('damage-aura')
    expect(damageAura?.preset('fire-aura').payload.recognizedPresetId).toBe('fire-aura')
  })

  it('returns undefined for unknown family ids', () => {
    expect(getPresetFamilyOffer('monster-action', 'natural-weapon', 'not-a-family')).toBeUndefined()
    expect(
      getPresetFamilyOffer('monster-action', 'natural-weapon', 'breath-weapon'),
    ).toBeUndefined()
    expect(getPresetFamilyOffer('creature-trait', 'save', 'breath-weapon')).toBeUndefined()
  })
})

describe('getRegisteredFlatPresetSelection', () => {
  it('resolves flat presets such as constrict', () => {
    const selection = getRegisteredFlatPresetSelection('monster-action', 'save', 'constrict')
    expect(selection?.payload.recognizedPresetId).toBe('constrict')
    expect(selection?.payload.target).toMatchObject({ definition: 'monster-action', kind: 'save' })
  })

  it('returns undefined when the preset is not registered', () => {
    expect(
      getRegisteredFlatPresetSelection('monster-action', 'save', 'missing-flat-preset'),
    ).toBeUndefined()
  })
})

describe('shipped preset offers', () => {
  const definitions = [
    ...listRegisteredDefinitions({ namespace: 'monster-action' }),
    ...listRegisteredDefinitions({ namespace: 'creature-trait' }),
  ]

  for (const definition of definitions) {
    const { namespace, definitionId, acquisitionTarget } = definition
    for (const preset of definition.flatPresets.values()) {
      it(`creates flat preset ${namespace}/${definitionId}/${preset.id}`, () => {
        const selection = getRegisteredFlatPresetSelection(namespace, definitionId, preset.id)!
        const draft = selection.createDraft('row')
        expect(draft).toMatchObject({ id: 'row', recognizedPresetId: preset.id })
        expect(draft).not.toHaveProperty('familyId')
        expect(
          monsterSectionAllowsPreset('actions', {
            definitionId,
            recognizedPresetId: preset.id,
          }),
        ).toBe(true)
        expect(monsterActionDraftSchema.safeParse(draft).success).toBe(true)
      })
    }

    if (acquisitionTarget.definition === 'monster-trait' && definition.families.size === 0) {
      it(`creates the flat monster trait ${definitionId}`, () => {
        const offer = { kind: 'monster-trait', definitionId } as const
        const selection = getDirectCreatureTraitOffer('monster', offer)!
        expect(getDirectCreatureTraitOffer('species', offer)).toBeUndefined()
        expect(monsterTraitDraftSchema.safeParse(selection.createDraft('row')).success).toBe(true)
      })
    }

    for (const family of definition.families.values()) {
      const offer = getPresetFamilyOffer(namespace, definitionId, family.id)!
      const variants = [
        { id: undefined, selection: offer.generic() },
        ...family.presets.map(({ id }) => ({ id, selection: offer.preset(id) })),
      ]
      for (const { id, selection } of variants) {
        for (const host of definition.hosts) {
          it(`creates ${namespace}/${definitionId}/${family.id}/${id ?? 'generic'} on ${host}`, () => {
            const draft = selection.createDraft('row')
            expect(draft).toMatchObject({ id: 'row', familyId: family.id })
            expect(draft.recognizedPresetId).toBe(id)
            expect(selection.payload.target).toEqual(acquisitionTarget)
            if (acquisitionTarget.definition === 'monster-action') {
              const identity = { definitionId, familyId: family.id, recognizedPresetId: id }
              expect(monsterSectionAllowsPreset('actions', identity)).toBe(true)
              expect(monsterSectionAllowsPreset('reactions', identity)).toBe(false)
              expect(monsterSectionAllowsPreset('legendaryActions', identity)).toBe(false)
              expect(monsterSectionAllowsPreset('bonusActions', identity)).toBe(false)
              expect(monsterActionDraftSchema.safeParse(draft).success).toBe(true)
            } else if (host === 'monster') {
              expect(monsterTraitDraftSchema.safeParse(draft).success).toBe(true)
            } else {
              expect(templateContentTraitSchema.safeParse(draft).success).toBe(true)
            }
          })
        }
      }
    }
  }
})
