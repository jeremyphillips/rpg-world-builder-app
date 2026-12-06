import { describe, expect, it } from 'vitest'

import { templateContentTraitSchema } from '../../creature/traits/assignment/schema'
import { getDirectCreatureTraitOffer } from '../../creature/traits/assignment/acquisition'
import {
  monsterActionDraftSchema,
  monsterReactionSchema,
} from '../../monster/action/section-tuples'
import { monsterTraitDraftSchema } from '../../monster/traits'
import { getPresetFamilyOffer, getRegisteredFlatPresetSelection } from '../preset-offers'
import { listRegisteredDefinitions } from '../mechanical-definition-registry'

describe('host attachment negative harness', () => {
  it('rejects cross-namespace preset family offers', () => {
    expect(getPresetFamilyOffer('creature-trait', 'save', 'breath-weapon')).toBeUndefined()
    expect(
      getPresetFamilyOffer('monster-action', 'natural-weapon', 'light-sensitivity'),
    ).toBeUndefined()
  })

  it('rejects flat presets bound to the wrong definition namespace', () => {
    expect(getRegisteredFlatPresetSelection('creature-trait', 'save', 'constrict')).toBeUndefined()
    expect(
      getRegisteredFlatPresetSelection('monster-action', 'natural-weapon', 'fire-aura'),
    ).toBeUndefined()
  })

  it('rejects monster-trait acquisition on species when the definition is monster-only', () => {
    for (const definition of listRegisteredDefinitions({ namespace: 'creature-trait' })) {
      if (!definition.hosts.includes('monster') || definition.hosts.includes('species')) continue
      if (definition.families.size > 0) continue
      const offer = { kind: 'monster-trait' as const, definitionId: definition.definitionId }
      expect(getDirectCreatureTraitOffer('species', offer)).toBeUndefined()
      const monsterSelection = getDirectCreatureTraitOffer('monster', offer)
      if (!monsterSelection) continue
      const draft = monsterSelection.createDraft('row-negative')
      expect(monsterTraitDraftSchema.safeParse(draft).success).toBe(true)
      expect(templateContentTraitSchema.safeParse(draft).success).toBe(false)
    }
  })

  it('rejects species template drafts on monster hosts when templates are species-only', () => {
    for (const definition of listRegisteredDefinitions({ namespace: 'creature-trait' })) {
      if (!definition.hosts.includes('species') || definition.hosts.includes('monster')) continue
      for (const family of definition.families.values()) {
        const offer = getPresetFamilyOffer('creature-trait', definition.definitionId, family.id)
        expect(offer).toBeDefined()
        if (!offer) continue
        const draft = offer.generic().createDraft('species-only')
        expect(templateContentTraitSchema.safeParse(draft).success).toBe(true)
        expect(monsterTraitDraftSchema.safeParse(draft).success).toBe(false)
      }
    }
  })

  it('rejects action kinds on sections outside the host tuple', () => {
    const parryOnActions = monsterActionDraftSchema.safeParse({
      id: 'parry',
      kind: 'parry',
      name: 'Parry',
      acBonus: 2,
    })
    expect(parryOnActions.success).toBe(false)

    const naturalWeaponOnReactions = monsterReactionSchema.safeParse({
      id: 'bite',
      kind: 'natural-weapon',
      name: 'Bite',
      mode: 'melee',
      reach: 5,
      damage: { dice: { count: 1, faces: 4 } },
      damageType: 'piercing',
    })
    expect(naturalWeaponOnReactions.success).toBe(false)
  })

  it('requires every registered definition to declare at least one host', () => {
    const missing = (
      [
        ...listRegisteredDefinitions({ namespace: 'monster-action' }),
        ...listRegisteredDefinitions({ namespace: 'creature-trait' }),
      ] as const
    ).filter((definition) => definition.hosts.length === 0)
    expect(missing.map((row) => `${row.namespace}:${row.definitionId}`)).toEqual([])
  })
})
