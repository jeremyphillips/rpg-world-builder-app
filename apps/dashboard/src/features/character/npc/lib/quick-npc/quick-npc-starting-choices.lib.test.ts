import { describe, expect, it } from 'vitest'

import {
  formatGrantCardProficiencySourceLabel,
  indexCharacterBuildCatalog,
  buildSelectionSourceLabelCatalogIndex,
  resolveProficiencyChoiceSetPresentation,
  resolveSearchPlaceholder,
  type ChoiceSet,
  type NpcStartingChoices,
  type StartingChoiceContribution,
} from '@rpg/contracts'

import {
  createCampaignNpcBuilderContextFixture,
  populatedBuilderCatalog,
} from '../../../lib/fixtures/character-builder-fixtures'
import {
  formatFixedGrantProvenance,
  formatStartingChoiceCategorySummary,
  formatStartingChoiceProvenance,
  groupStartingChoicesByKind,
  resolveStartingChoiceCategoryAllowanceStatus,
  normalizeStartingChoiceOverride,
  startingChoiceAllowancePresentation,
  startingChoiceFillsMatch,
  startingChoiceHasNamedAttribution,
  startingChoiceResetLabel,
  startingChoiceShowSuggestedReset,
  startingChoiceItemSuggestionCopy,
  startingChoiceItemSuggestionHint,
  startingChoiceComboboxSearchNoun,
} from './quick-npc-starting-choices.lib'

describe('startingChoiceComboboxSearchNoun', () => {
  it('maps add-row categories to domain vocabulary for search placeholders', () => {
    expect(resolveSearchPlaceholder(startingChoiceComboboxSearchNoun('skill'))).toBe(
      'Search skills…',
    )
    expect(resolveSearchPlaceholder(startingChoiceComboboxSearchNoun('language'))).toBe(
      'Search languages…',
    )
  })
})

function allowance(
  overrides: Partial<Extract<StartingChoiceContribution, { mechanic: 'choice-allowance' }>> = {},
): Extract<StartingChoiceContribution, { mechanic: 'choice-allowance' }> {
  return {
    id: 'npcTemplate:guard:skills',
    category: 'skill',
    mechanic: 'choice-allowance',
    selectedIds: ['athletics', 'perception'],
    allowance: { min: 2, max: 2 },
    owner: { ownerKind: 'npcTemplate', ownerLabel: 'Guard' },
    choiceSetId: 'npcTemplate:guard:skills',
    overridden: false,
    suggestedBy: {
      athletics: [{ kind: 'role', id: 'guard' }],
      perception: [{ kind: 'role', id: 'guard' }],
    },
    ...overrides,
  }
}

function allowanceChoiceSet(
  entry: Extract<StartingChoiceContribution, { mechanic: 'choice-allowance' }>,
  eligibleOptionIds?: readonly string[],
): ChoiceSet {
  const optionIds = new Set(eligibleOptionIds ?? entry.selectedIds)
  return {
    id: entry.choiceSetId,
    sourceType: 'npcTemplate',
    sourceId: 'guard',
    choiceType: 'skillProficiency',
    label: 'Skills',
    min: entry.allowance.min,
    max: entry.allowance.max,
    options: [...optionIds].map((id) => ({ id, label: id })),
    required: true,
    completion: 'strict',
  } as ChoiceSet
}

function fixedGrant(): Extract<StartingChoiceContribution, { mechanic: 'fixed-grant' }> {
  return {
    id: 'fixed:skill:speciesTrait:srd-cc-5.2.1:elf:keen-senses',
    category: 'skill',
    mechanic: 'fixed-grant',
    selectedIds: ['perception'],
    owner: { ownerKind: 'species', ownerLabel: 'Elf', featureLabel: 'Keen Senses' },
    source: {
      kind: 'speciesTrait',
      sourceId: 'srd-cc-5.2.1:elf',
      grantId: 'keen-senses',
    },
  }
}

const buildContext = createCampaignNpcBuilderContextFixture({ catalog: populatedBuilderCatalog })

describe('formatStartingChoiceCategorySummary', () => {
  it('joins up to three unique labels', () => {
    expect(formatStartingChoiceCategorySummary(['Perception', 'Athletics', 'Intimidation'])).toBe(
      'Perception, Athletics, Intimidation',
    )
  })

  it('dedupes labels and truncates with + N', () => {
    expect(
      formatStartingChoiceCategorySummary([
        'Perception',
        'Perception',
        'Athletics',
        'Intimidation',
        'Stealth',
        'Survival',
      ]),
    ).toBe('Perception, Athletics, Intimidation + 2')
  })

  it('returns empty string when no labels', () => {
    expect(formatStartingChoiceCategorySummary([])).toBe('')
  })
})

describe('formatStartingChoiceProvenance', () => {
  it('uses grant-card copy for fixed grants and manual copy for constraints', () => {
    const catalog = buildSelectionSourceLabelCatalogIndex({
      catalogIndex: indexCharacterBuildCatalog(buildContext.catalog),
      characterCreationRules: buildContext.characterCreationRules,
    })
    expect(formatFixedGrantProvenance(fixedGrant(), buildContext)).toBe(
      formatGrantCardProficiencySourceLabel([fixedGrant().source], catalog),
    )
    expect(
      formatStartingChoiceProvenance(
        {
          id: 'constraint:requiredWeaponIds',
          category: 'weapon',
          mechanic: 'explicit-constraint',
          constraint: 'requiredWeaponIds',
          owner: {},
          selectedIds: ['spear'],
        },
        buildContext,
      ),
    ).toBe('Added manually')
  })
})

describe('startingChoiceAllowancePresentation', () => {
  it('delegates to the shared ChoiceSet presentation resolver', () => {
    const choiceSet: ChoiceSet = {
      id: 'species:srd-cc-5.2.1:elf:trait:keen-senses:skillProficiency',
      sourceType: 'species',
      sourceId: 'srd-cc-5.2.1:elf',
      choiceType: 'skillProficiency',
      label: 'Keen Senses',
      min: 1,
      max: 1,
      required: true,
      options: [
        { id: 'insight', label: 'Insight' },
        { id: 'perception', label: 'Perception' },
        { id: 'survival', label: 'Survival' },
      ],
      provenance: {
        ownerKind: 'species',
        ownerLabel: 'Elf',
        featureLabel: 'Keen Senses',
      },
    }
    const contribution = allowance({
      id: choiceSet.id,
      choiceSetId: choiceSet.id,
      selectedIds: ['perception'],
      allowance: { min: 1, max: 1 },
      owner: { ownerKind: 'species', ownerLabel: 'Elf', featureLabel: 'Keen Senses' },
      suggestedBy: { perception: [] },
    })
    const choices = {
      contributions: [contribution],
      removedOverrideIds: [],
      pinnedChoiceSetIds: [],
      draft: {} as NpcStartingChoices['draft'],
      resolvedChoiceSets: [choiceSet],
    } satisfies Pick<
      NpcStartingChoices,
      'contributions' | 'removedOverrideIds' | 'pinnedChoiceSetIds' | 'draft' | 'resolvedChoiceSets'
    > as NpcStartingChoices

    expect(startingChoiceAllowancePresentation(choices, contribution)).toEqual(
      resolveProficiencyChoiceSetPresentation(choiceSet),
    )
  })
})

const guardRole = { kind: 'role' as const, id: 'guard' as const }
const captainTitle = {
  kind: 'title' as const,
  organizationId: 'watch',
  titleId: 'captain',
}
const elfSpecies = { kind: 'species' as const, id: 'elf' }
const userSource = { kind: 'user' as const }

describe('startingChoiceItemSuggestionHint', () => {
  it('shows up to two sources inline and truncates the rest', () => {
    expect(
      startingChoiceItemSuggestionHint({
        selectedId: 'athletics',
        suggestedBy: { athletics: [guardRole], perception: [] },
        labels: { template: 'Guard' },
      }),
    ).toBe('Suggested by Guard role')
    expect(
      startingChoiceItemSuggestionHint({
        selectedId: 'perception',
        suggestedBy: { athletics: [guardRole], perception: [] },
        labels: { template: 'Guard' },
      }),
    ).toBeUndefined()
    expect(
      startingChoiceItemSuggestionHint({
        selectedId: 'insight',
        suggestedBy: { insight: [guardRole, captainTitle] },
        labels: { template: 'Guard', title: 'Captain' },
      }),
    ).toBe('Suggested by Guard role · Captain title')
    expect(
      startingChoiceItemSuggestionCopy({
        selectedId: 'insight',
        suggestedBy: { insight: [guardRole, captainTitle, elfSpecies, userSource] },
        labels: { template: 'Guard', title: 'Captain', species: 'Elf' },
      }),
    ).toEqual({
      hint: 'Suggested by Guard role +3',
      title: 'Suggested by Guard role · Captain title · Elf species · You',
    })
  })
})

describe('startingChoiceResetLabel', () => {
  it('uses suggested copy when the canonical fill has a named source', () => {
    expect(startingChoiceResetLabel({ count: 1, namedAttribution: true })).toBe(
      'Use suggested choice',
    )
    expect(startingChoiceResetLabel({ count: 2, namedAttribution: true })).toBe(
      'Use suggested choices',
    )
    expect(startingChoiceResetLabel({ count: 1, namedAttribution: false })).toBe(
      'Reset to default choice',
    )
    expect(startingChoiceResetLabel({ count: 2, namedAttribution: false })).toBe(
      'Reset to default choices',
    )
  })
})

describe('startingChoiceHasNamedAttribution', () => {
  it('is true when any selected value has a labelable source', () => {
    expect(
      startingChoiceHasNamedAttribution({
        selectedIds: ['athletics', 'insight'],
        suggestedBy: { athletics: [guardRole], insight: [] },
        labels: { template: 'Guard' },
      }),
    ).toBe(true)
    expect(
      startingChoiceHasNamedAttribution({
        selectedIds: ['insight'],
        suggestedBy: { insight: [] },
      }),
    ).toBe(false)
  })
})

describe('startingChoiceFillsMatch', () => {
  it('compares ordered ids', () => {
    expect(startingChoiceFillsMatch(['a', 'b'], ['a', 'b'])).toBe(true)
    expect(startingChoiceFillsMatch(['a', 'b'], ['b', 'a'])).toBe(false)
    expect(startingChoiceFillsMatch(['a'], ['a', 'b'])).toBe(false)
  })
})

describe('normalizeStartingChoiceOverride', () => {
  const choiceSetForAllowance = (
    ids: readonly string[],
    allowance: { min: number; max: number },
  ): ChoiceSet =>
    ({
      id: 'test-allowance',
      sourceType: 'npcTemplate',
      sourceId: 'guard',
      choiceType: 'skillProficiency',
      label: 'Skills',
      min: allowance.min,
      max: allowance.max,
      required: true,
      completion: 'strict',
      options: ids.map((id) => ({ id, label: id })),
    }) as ChoiceSet

  it('deletes a fill that matches the canonical order', () => {
    const choiceSet = choiceSetForAllowance(['a', 'b'], { min: 2, max: 2 })
    expect(
      normalizeStartingChoiceOverride({
        currentIds: ['a', 'b'],
        canonicalIds: ['a', 'b'],
        choiceSet,
      }),
    ).toBeUndefined()
    expect(
      normalizeStartingChoiceOverride({
        currentIds: ['b'],
        canonicalIds: ['a', 'b'],
        choiceSet,
      }),
    ).toEqual(['b'])
  })

  it('keeps a partial override even when it is a prefix of the canonical fill', () => {
    expect(
      normalizeStartingChoiceOverride({
        currentIds: ['a'],
        canonicalIds: ['a', 'b'],
        choiceSet: choiceSetForAllowance(['a', 'b'], { min: 2, max: 2 }),
      }),
    ).toEqual(['a'])
  })
})

describe('startingChoiceShowSuggestedReset', () => {
  it('shows when the current fill differs from canonical, even without a traced source', () => {
    expect(
      startingChoiceShowSuggestedReset({
        currentIds: ['athletics', 'perception'],
        canonical: { selectedIds: ['athletics', 'perception'] },
        overridden: true,
      }),
    ).toBe(false)
    expect(
      startingChoiceShowSuggestedReset({
        currentIds: ['athletics'],
        canonical: { selectedIds: ['athletics', 'perception'] },
        overridden: true,
      }),
    ).toBe(true)
    expect(
      startingChoiceShowSuggestedReset({
        currentIds: ['a'],
        canonical: { selectedIds: ['b'] },
        overridden: true,
      }),
    ).toBe(true)
    expect(
      startingChoiceShowSuggestedReset({
        currentIds: ['a'],
        canonical: { selectedIds: ['b'] },
        overridden: false,
      }),
    ).toBe(false)
  })
})

describe('resolveStartingChoiceCategoryAllowanceStatus', () => {
  it('returns none when the category has no choice allowances', () => {
    expect(
      resolveStartingChoiceCategoryAllowanceStatus({
        entries: [fixedGrant()],
        overrides: {},
        choiceSets: [],
      }),
    ).toBe('none')
  })

  it('returns incomplete when any allowance is underfilled', () => {
    const entry = allowance({
      selectedIds: ['perception'],
      allowance: { min: 2, max: 2 },
    })
    expect(
      resolveStartingChoiceCategoryAllowanceStatus({
        entries: [entry],
        overrides: {},
        choiceSets: [allowanceChoiceSet(entry)],
      }),
    ).toBe('incomplete')
  })

  it('returns complete when every allowance meets its minimum', () => {
    const entry = allowance({
      selectedIds: ['athletics', 'perception'],
      allowance: { min: 2, max: 2 },
    })
    expect(
      resolveStartingChoiceCategoryAllowanceStatus({
        entries: [entry],
        overrides: {},
        choiceSets: [allowanceChoiceSet(entry)],
      }),
    ).toBe('complete')
  })

  it('returns incomplete when stale selections inflate raw length but quota is unmet', () => {
    const entry = allowance({
      selectedIds: ['athletics', 'removed-skill'],
      allowance: { min: 2, max: 2 },
    })
    expect(
      resolveStartingChoiceCategoryAllowanceStatus({
        entries: [entry],
        overrides: {},
        choiceSets: [allowanceChoiceSet(entry, ['athletics', 'perception'])],
      }),
    ).toBe('incomplete')
  })
})

describe('groupStartingChoicesByKind', () => {
  it('orders fixed grants before allowances and constraints', () => {
    const categories = groupStartingChoicesByKind({
      contributions: [
        {
          id: 'constraint:requiredWeaponIds',
          category: 'weapon',
          mechanic: 'explicit-constraint',
          constraint: 'requiredWeaponIds',
          owner: {},
          selectedIds: ['spear'],
        },
        allowance(),
        fixedGrant(),
      ],
      removedOverrideIds: [],
      pinnedChoiceSetIds: [],
      draft: {} as never,
      resolvedChoiceSets: [],
    })

    const skills = categories.find((category) => category.kind === 'skill')
    expect(skills?.entries.map((row) => row.mechanic)).toEqual(['fixed-grant', 'choice-allowance'])
    expect(categories.map((category) => category.kind)).toEqual(['skill'])
  })
})
