import { describe, expect, it } from 'vitest'

import { INCOMPLETE_TRAIT_MESSAGE } from '../../../../facing/facing-reason-message.lib'
import {
  resolveTraitStatBlockRulesFacing,
  resolveTraitStatBlockRulesFacingForFormRow,
} from '../resolve-trait-stat-block-rules-facing'

const monsterHost = {
  name: 'Lich',
  lair: { enabled: true, experience: { mode: 'suggested' as const } },
  forms: { profileFormId: 'true', trueForm: { kind: 'profile' as const }, definedForms: [] },
  movement: [{ mode: 'walk' as const, feet: 30 as const }],
  abilityScores: { con: 20, str: 10, dex: 20, int: 10, wis: 10, cha: 10 },
  challengeRating: '10' as const,
  actions: [],
  bonusActions: [],
  reactions: [],
}

describe('resolveTraitStatBlockRulesFacingForFormRow', () => {
  it('formats legendary resistance with lair-enabled stat-block heading', () => {
    const facing = resolveTraitStatBlockRulesFacingForFormRow({
      row: {
        id: 'legendary-resistance',
        kind: 'template',
        templateId: 'legendary-resistance',
        config: { uses: { normal: 4, inLair: 5 } },
      },
      monster: monsterHost,
    })
    expect(facing?.heading).toBe('Legendary Resistance (4/Day, or 5/Day in Lair)')
    expect(facing?.proseText).toContain('fails a saving throw')
  })

  it('omits in-lair notation when lair enhancements are off', () => {
    const facing = resolveTraitStatBlockRulesFacingForFormRow({
      row: {
        id: 'legendary-resistance',
        kind: 'template',
        templateId: 'legendary-resistance',
        config: { uses: { normal: 4, inLair: 5 } },
      },
      monster: { ...monsterHost, lair: { enabled: false } },
    })
    expect(facing?.heading).toBe('Legendary Resistance (4/Day)')
  })

  it('resolves death burst DC from monster ability scores and challenge rating', () => {
    const facing = resolveTraitStatBlockRulesFacingForFormRow({
      row: {
        id: 'burst',
        definitionId: 'death-burst',
        resolution: {
          selectionMode: 'self',
          areaOfEffect: { shape: 'emanation', radius: { value: 30, unit: 'ft' } },
          method: {
            kind: 'saving-throw',
            ability: 'dex',
            dcSource: {
              kind: 'ability',
              reference: { kind: 'ability', ability: 'dex' },
              proficient: true,
            },
          },
          effects: [
            {
              id: 'fire',
              kind: 'damage',
              roll: { dice: { count: 9, faces: 6 } },
              damageType: 'fire',
            },
          ],
          outcomes: [
            {
              result: 'failed-save',
              effects: [{ kind: 'effect-reference', effectId: 'fire', amount: 'full' }],
            },
            {
              result: 'successful-save',
              effects: [{ kind: 'effect-reference', effectId: 'fire', amount: 'half' }],
            },
          ],
        },
      },
      monster: monsterHost,
    })
    expect(facing?.proseText).toContain('DC 17')
  })

  it('keeps grapple damage guidance when configuration is incomplete', () => {
    const facing = resolveTraitStatBlockRulesFacingForFormRow({
      row: {
        id: 'barbs',
        definitionId: 'grapple-damage',
        relationships: ['grappling', 'grappled-by'],
      },
      monster: monsterHost,
    })
    expect(facing?.heading).toBe('Grapple Damage')
    expect(facing?.descriptionHtml).toContain(INCOMPLETE_TRAIT_MESSAGE)
  })

  it('projects persisted template traits through the monster host', () => {
    const facing = resolveTraitStatBlockRulesFacing({
      trait: {
        id: 'legendary-resistance',
        kind: 'template',
        templateId: 'legendary-resistance',
        config: { uses: { normal: 4, inLair: 5 } },
      },
      monster: monsterHost,
    })
    expect(facing?.heading).toBe('Legendary Resistance (4/Day, or 5/Day in Lair)')
    expect(facing?.proseText).toContain('fails a saving throw')
  })
})
