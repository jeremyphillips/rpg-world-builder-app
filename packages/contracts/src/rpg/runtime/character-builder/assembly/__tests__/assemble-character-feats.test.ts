import { describe, expect, it } from 'vitest'

import { indexCharacterBuildCatalog } from '../../context'
import { createEmptyCharacterBuilderDraft } from '../../draft/draft'
import { resolveEffectiveAbilityScores } from '../../abilities/resolve-effective-ability-scores'
import { builderTestCatalog } from '../../__tests__/fixtures/test-fixtures'
import type { Feat } from '../../../../content/feat'

const FIGHTER_ID = 'srd-cc-5.2.1:fighter'
const ASI_FEAT_ID = 'srd-cc-5.2.1:ability-score-improvement'

describe('assembleCharacterFeats', () => {
  const catalogIndex = indexCharacterBuildCatalog(builderTestCatalog)
  const fighter = catalogIndex.classes.get(FIGHTER_ID)!

  it('derives effective scores once and reproduces the same totals on repeat', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 4 },
      abilities: {
        scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
      },
    }
    const occurrenceKey = `class:${fighter.id}:feature:ability-score-improvement-4:grant:general-feat:0`
    const configuration = {
      kind: 'abilityScoreImprovement' as const,
      mode: 'plus2' as const,
      abilities: ['str'] as ('str' | 'dex' | 'con' | 'int' | 'wis' | 'cha')[],
    }
    const featsById = new Map([
      [
        ASI_FEAT_ID,
        {
          id: ASI_FEAT_ID,
          slug: 'ability-score-improvement',
          name: 'Ability Score Improvement',
          rulesText: '',
          creation: {
            kind: 'abilityScoreImprovement' as const,
            abilityScoreCap: 20,
          },
        } as const,
      ],
    ]) as unknown as Map<string, Feat>

    const input = {
      draft,
      featConfigurations: { [occurrenceKey]: configuration },
      orderedFeatIds: [{ occurrenceKey, featId: ASI_FEAT_ID }],
      featsById,
    }

    const first = resolveEffectiveAbilityScores(input)
    const second = resolveEffectiveAbilityScores(input)
    expect(first.str).toBe(17)
    expect(second).toEqual(first)
  })
})
