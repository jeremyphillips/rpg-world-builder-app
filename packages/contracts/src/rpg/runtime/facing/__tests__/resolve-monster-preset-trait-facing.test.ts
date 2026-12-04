import { proficiencyBonusForChallengeRating } from '../../../vocab/challenge-rating'
import { formatMonsterStatBlockSubject } from '../../monster/presentation/spell-entry-presentation'
import { describe, expect, it } from 'vitest'

import { resolveMonsterPresetTraitFacing } from '../resolve-monster-preset-trait-facing'

describe('resolveMonsterPresetTraitFacing', () => {
  it('formats preset save DC from the monster host save dc context', () => {
    const subject = formatMonsterStatBlockSubject('Balor')
    const trait = {
      id: 'burst',
      definitionId: 'death-burst' as const,
      resolution: {
        selectionMode: 'self' as const,
        areaOfEffect: { shape: 'emanation' as const, radius: { value: 30, unit: 'ft' as const } },
        method: {
          kind: 'saving-throw' as const,
          ability: 'dex' as const,
          dcSource: {
            kind: 'ability' as const,
            reference: { kind: 'ability' as const, ability: 'dex' as const },
            proficient: true,
          },
        },
        effects: [
          {
            id: 'fire',
            kind: 'damage' as const,
            roll: { dice: { count: 9, faces: 6 } },
            damageType: 'fire' as const,
          },
        ],
        outcomes: [
          {
            result: 'failed-save' as const,
            effects: [
              { kind: 'effect-reference' as const, effectId: 'fire', amount: 'full' as const },
            ],
          },
          {
            result: 'successful-save' as const,
            effects: [
              { kind: 'effect-reference' as const, effectId: 'fire', amount: 'half' as const },
            ],
          },
        ],
      },
    }
    const withoutScores = resolveMonsterPresetTraitFacing({
      subject,
      trait,
      movement: { movement: { walk: 30 } },
      host: {
        host: 'monster',
        subject,
        lairEnabled: false,
        saveDcContext: { proficiencyBonus: proficiencyBonusForChallengeRating('10') },
      },
    })
    const withScores = resolveMonsterPresetTraitFacing({
      subject,
      trait,
      movement: { movement: { walk: 30 } },
      host: {
        host: 'monster',
        subject,
        lairEnabled: false,
        saveDcContext: {
          abilityScores: { dex: 20 },
          proficiencyBonus: proficiencyBonusForChallengeRating('10'),
        },
      },
    })
    expect(withoutScores.status).toBe('ready')
    expect(withScores.status).toBe('ready')
    if (withoutScores.status !== 'ready' || withScores.status !== 'ready') return
    const withoutProse = JSON.stringify(withoutScores.document.blocks)
    const withProse = JSON.stringify(withScores.document.blocks)
    expect(withProse).toContain('DC 17')
    expect(withProse).not.toBe(withoutProse)
  })
})
