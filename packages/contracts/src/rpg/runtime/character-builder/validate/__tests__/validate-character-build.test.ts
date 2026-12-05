import { describe, expect, it } from 'vitest'

import { characterBuilderValidationMessages } from '../../messages/character-builder-messages'
import { formatFieldMessage } from '../../../../../validation/define-message'
import { abilityValidationMessages } from '../../../../vocab/ability-messages'
import type { CampaignNpcBuildContext } from '../../context'
import { createEmptyCharacterBuilderDraft } from '../../draft/draft'
import type { CharacterBuilderDraft } from '../../draft/draft'
import {
  builderTestContext,
  testCharacterBuildResolution,
} from '../../__tests__/fixtures/test-fixtures'
import { ORIGIN_LANGUAGES_CHOICE_ID } from '../../../../primitives/proficiency/character-creation-proficiency-rules'
import { resolveCharacterBuild } from '../../resolution/resolve-character-build'
import {
  highLevelWizardSpell,
  spellcastingTestContext,
  wizardCantrips,
  wizardClass,
  wizardLevelOneSpells,
} from '../../__tests__/fixtures/spellcasting-test-fixtures'
import { validateCharacterBuild } from '../validate-character-build'

function makeCompleteDraft(overrides: Partial<CharacterBuilderDraft> = {}): CharacterBuilderDraft {
  return {
    ...createEmptyCharacterBuilderDraft(),
    identity: { name: 'Verna', alignment: 'ng', gender: 'female' },
    species: { speciesId: 'srd-cc-5.2.1:dwarf' },
    class: { classId: 'srd-cc-5.2.1:fighter', level: 1 },
    abilities: {
      method: 'standard-array',
      scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
    },
    ...overrides,
    choiceSelections: {
      'class:srd-cc-5.2.1:fighter:class-skills': [
        'srd-cc-5.2.1:athletics',
        'srd-cc-5.2.1:acrobatics',
      ],
      [`ruleset:srd-cc-5.2.1:${ORIGIN_LANGUAGES_CHOICE_ID}`]: ['elvish', 'dwarvish'],
      ...overrides.choiceSelections,
    },
  }
}

describe('validateCharacterBuild', () => {
  it('draft phase always returns ok with advisory issues', () => {
    const result = validateCharacterBuild(
      createEmptyCharacterBuilderDraft(),
      builderTestContext,
      'draft',
    )
    expect(result.ok).toBe(true)
    expect(result.issues.length).toBeGreaterThan(0)
  })

  it('stepSubmit blocks identity when name is missing', () => {
    const result = validateCharacterBuild(
      createEmptyCharacterBuilderDraft(),
      builderTestContext,
      'stepSubmit',
      { stepId: 'identity' },
    )
    expect(result.ok).toBe(false)
    expect(result.issues.some((issue) => issue.code === 'name_required')).toBe(true)
  })

  it('stepSubmit blocks choice steps when resolution choices are unavailable', () => {
    const draft = makeCompleteDraft()
    const unavailableCatalogContext = {
      ...builderTestContext,
      catalog: {} as typeof builderTestContext.catalog,
    }
    const result = validateCharacterBuild(draft, unavailableCatalogContext, 'stepSubmit', {
      stepId: 'proficiencies',
      resolution: resolveCharacterBuild(draft, unavailableCatalogContext),
    })
    expect(result.ok).toBe(false)
    expect(result.issues.some((issue) => issue.code === 'choice_sets_loading')).toBe(true)
    expect(result.issues[0]?.message).toBe(
      formatFieldMessage(characterBuilderValidationMessages.choiceSetsLoading()),
    )
  })

  it('enforces standard-array multiset only when method is standard-array', () => {
    const invalidStandard = validateCharacterBuild(
      makeCompleteDraft({
        abilities: {
          method: 'standard-array',
          scores: { str: 16, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
        },
      }),
      builderTestContext,
      'stepSubmit',
      { stepId: 'abilities' },
    )
    expect(invalidStandard.ok).toBe(false)
    expect(
      invalidStandard.issues.some((issue) => issue.code === 'standard_array_exact_assignment'),
    ).toBe(true)
    expect(
      invalidStandard.issues.find((issue) => issue.code === 'standard_array_exact_assignment')
        ?.message,
    ).toBe(formatFieldMessage(characterBuilderValidationMessages.standardArrayExactAssignment()))

    const manualOk = validateCharacterBuild(
      makeCompleteDraft({
        abilities: {
          method: 'manual',
          scores: { str: 16, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
        },
      }),
      builderTestContext,
      'stepSubmit',
      { stepId: 'abilities' },
    )
    expect(manualOk.ok).toBe(true)
  })

  it('reports out-of-range ability scores with the range message', () => {
    const belowMin = validateCharacterBuild(
      makeCompleteDraft({
        abilities: {
          method: 'manual',
          scores: { str: 0, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
        },
      }),
      builderTestContext,
      'stepSubmit',
      { stepId: 'abilities' },
    )

    expect(belowMin.ok).toBe(false)
    expect(belowMin.issues.some((issue) => issue.code === 'ability_score_out_of_range')).toBe(true)
    expect(belowMin.issues[0]?.message).toBe(
      formatFieldMessage(abilityValidationMessages.characterScoreOutOfRange({ min: 1, max: 20 })),
    )
    expect(belowMin.issues[0]?.message).not.toContain('"f":')
  })

  it('finalSubmit requires alignment, gender, and all core steps', () => {
    const missingAlignment = validateCharacterBuild(
      makeCompleteDraft({ identity: { name: 'Verna' } }),
      builderTestContext,
      'finalSubmit',
    )
    expect(missingAlignment.ok).toBe(false)
    expect(missingAlignment.issues.some((issue) => issue.code === 'alignment_required')).toBe(true)
    expect(missingAlignment.issues.some((issue) => issue.code === 'gender_required')).toBe(true)

    const complete = validateCharacterBuild(makeCompleteDraft(), builderTestContext, 'finalSubmit')
    expect(complete.ok).toBe(true)
  })

  it('accepts no relationship edges and rejects unauthorized standalone drafts with edges', () => {
    const empty = validateCharacterBuild(makeCompleteDraft(), builderTestContext, 'finalSubmit')
    expect(empty.issues.some((issue) => issue.stepId === 'connections')).toBe(false)

    const unauthorized = validateCharacterBuild(
      makeCompleteDraft({
        relationshipEdges: [
          {
            id: 'edge-removed-org',
            kind: 'organizationMembership',
            characterId: '__new_character__',
            organizationId: 'removed-organization',
          },
        ],
      }),
      builderTestContext,
      'finalSubmit',
    )

    expect(unauthorized.issues).toContainEqual(
      expect.objectContaining({
        code: 'connections_unauthorized',
        stepId: 'connections',
      }),
    )
  })

  it('rejects duplicate organization membership edges', () => {
    const invalidDraft = makeCompleteDraft({
      relationshipEdges: [
        {
          id: 'edge-1',
          kind: 'organizationMembership',
          characterId: '__new_character__',
          organizationId: 'organization-1',
        },
        {
          id: 'edge-2',
          kind: 'organizationMembership',
          characterId: '__new_character__',
          organizationId: 'organization-1',
        },
      ],
    })

    const campaignNpcContext = {
      ...builderTestContext,
      characterKind: 'npc',

      rulesScope: { type: 'campaign', campaignId: 'campaign-1', rulesetId: 'srd-cc-5.2.1' },
      ownershipTarget: { type: 'campaign', campaignId: 'campaign-1' },
      acquisition: { kind: 'campaign_npc', campaignId: 'campaign-1' },
      playActor: { kind: 'npc' },
    } satisfies CampaignNpcBuildContext

    const result = validateCharacterBuild(invalidDraft, campaignNpcContext, 'finalSubmit')

    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: 'connections_invalid', stepId: 'connections' }),
    )
  })

  it('validates required ChoiceSet min/max on finalSubmit', () => {
    const draft = makeCompleteDraft()
    const result = validateCharacterBuild(draft, builderTestContext, 'finalSubmit', {
      resolution: testCharacterBuildResolution(draft, [
        {
          id: 'class:srd-cc-5.2.1:fighter:skills',
          sourceType: 'class',
          sourceId: 'srd-cc-5.2.1:fighter',
          choiceType: 'skillProficiency',
          label: 'Choose Skills',
          min: 2,
          max: 2,
          options: [{ id: 'srd-cc-5.2.1:athletics', label: 'Athletics' }],
          required: true,
          completion: 'strict',
        },
      ]),
    })

    expect(result.ok).toBe(false)
    expect(result.issues.some((issue) => issue.code === 'choice_set_unsatisfied')).toBe(true)
  })

  it('reports spell-specific choose, remove, stale, and wrong-level issues', () => {
    const cantripChoiceSet = {
      id: `spellcasting:${wizardClass.id}:cantrips`,
      sourceType: 'spellcasting' as const,
      sourceId: wizardClass.id,
      choiceType: 'cantrip' as const,
      label: 'Cantrips',
      min: 2,
      max: 2,
      options: wizardCantrips.slice(0, 2).map((spell) => ({ id: spell.id, label: spell.name })),
      required: true,
      completion: 'pool_relaxed' as const,
    }
    const spellChoiceSet = {
      id: `spellcasting:${wizardClass.id}:spells`,
      sourceType: 'spellcasting' as const,
      sourceId: wizardClass.id,
      choiceType: 'spell' as const,
      label: 'Prepared Spells',
      min: 1,
      max: 1,
      options: [{ id: wizardLevelOneSpells[0]!.id, label: wizardLevelOneSpells[0]!.name }],
      required: true,
      completion: 'strict' as const,
    }
    const wizardDraft = makeCompleteDraft({
      species: { speciesId: 'srd-cc-5.2.1:fixture-dwarf' },
      class: { classId: wizardClass.id, level: 1 },
    })

    const unsatisfiedDraft = {
      ...wizardDraft,
      choiceSelections: {
        [cantripChoiceSet.id]: [wizardCantrips[0]!.id],
      },
    }
    const unsatisfied = validateCharacterBuild(
      unsatisfiedDraft,
      spellcastingTestContext,
      'stepSubmit',
      {
        stepId: 'spells',
        resolution: testCharacterBuildResolution(
          unsatisfiedDraft,
          [cantripChoiceSet, spellChoiceSet],
          spellcastingTestContext,
        ),
      },
    )

    expect(unsatisfied.ok).toBe(false)
    expect(
      unsatisfied.issues.some(
        (issue) =>
          issue.code === 'choice_set_unsatisfied' &&
          issue.message ===
            formatFieldMessage(characterBuilderValidationMessages.chooseCantrips({ count: 1 })),
      ),
    ).toBe(true)
    expect(
      unsatisfied.issues.some(
        (issue) =>
          issue.code === 'choice_set_unsatisfied' &&
          issue.message ===
            formatFieldMessage(characterBuilderValidationMessages.chooseSpells({ count: 1 })),
      ),
    ).toBe(true)

    const tooManyDraft = {
      ...wizardDraft,
      choiceSelections: {
        [cantripChoiceSet.id]: wizardCantrips.slice(0, 3).map((spell) => spell.id),
      },
    }
    const tooMany = validateCharacterBuild(tooManyDraft, spellcastingTestContext, 'stepSubmit', {
      stepId: 'spells',
      resolution: testCharacterBuildResolution(
        tooManyDraft,
        [cantripChoiceSet],
        spellcastingTestContext,
      ),
    })

    expect(tooMany.ok).toBe(false)
    expect(tooMany.issues[0]?.message).toBe(
      formatFieldMessage(characterBuilderValidationMessages.removeCantrips({ count: 1 })),
    )

    const staleDraft = {
      ...wizardDraft,
      choiceSelections: {
        [cantripChoiceSet.id]: [wizardCantrips[0]!.id, 'srd-cc-5.2.1:removed-cantrip'],
      },
    }
    const stale = validateCharacterBuild(staleDraft, spellcastingTestContext, 'stepSubmit', {
      stepId: 'spells',
      resolution: testCharacterBuildResolution(
        staleDraft,
        [cantripChoiceSet],
        spellcastingTestContext,
      ),
    })

    expect(stale.ok).toBe(false)
    expect(stale.issues.some((issue) => issue.code === 'spell_no_longer_available')).toBe(true)
    expect(stale.issues.find((issue) => issue.code === 'spell_no_longer_available')?.message).toBe(
      formatFieldMessage(
        characterBuilderValidationMessages.spellNoLongerAvailable({
          spellLabel: 'srd-cc-5.2.1:removed-cantrip',
        }),
      ),
    )

    const wrongLevelDraft = {
      ...wizardDraft,
      choiceSelections: {
        [cantripChoiceSet.id]: [wizardCantrips[0]!.id, wizardCantrips[1]!.id],
        [spellChoiceSet.id]: [highLevelWizardSpell.id],
      },
    }
    const wrongLevel = validateCharacterBuild(
      wrongLevelDraft,
      spellcastingTestContext,
      'stepSubmit',
      {
        stepId: 'spells',
        resolution: testCharacterBuildResolution(
          wrongLevelDraft,
          [cantripChoiceSet, spellChoiceSet],
          spellcastingTestContext,
        ),
      },
    )

    expect(wrongLevel.ok).toBe(false)
    expect(wrongLevel.issues.some((issue) => issue.code === 'spell_not_selectable_at_level')).toBe(
      true,
    )
    expect(
      wrongLevel.issues.find((issue) => issue.code === 'spell_not_selectable_at_level')?.message,
    ).toBe(
      formatFieldMessage(
        characterBuilderValidationMessages.spellNotSelectableAtLevel({
          spellLabel: 'Fireball',
          maxLevel: 1,
        }),
      ),
    )
  })
})
