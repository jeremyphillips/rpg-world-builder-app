import { describe, expect, it } from 'vitest'

import { testCharacterBuildResolution } from './fixtures/test-fixtures'

import { CHARACTER_BUILDER_STEP_IDS } from '../../../character-builder/step-ids'
import {
  BUILDER_STEPS,
  CHOICE_STEP_IDS,
  CHOICE_TYPE_STEP,
  getBuilderStepStatus,
  getChoiceSetStepId,
  isBuilderStepComplete,
  isChoiceStep,
  resolveEffectiveBuilderSteps,
  isEffectiveBuilderStep,
  getBuilderStepCompactDescription,
  getBuilderStepDescription,
  resolveBuilderStepDescription,
  STEP_CHOICE_TYPES_BY_STEP,
} from '../steps'
import type { BuilderStep } from '../steps'
import type { CampaignNpcBuildContext, CampaignPcBuildContext } from '../context'
import { createCharacterBuildContext } from './fixtures/test-fixtures'
import { CHOICE_TYPES } from '../choice-set'
import { createEmptyCharacterBuilderDraft } from '../draft/draft'
import type { CharacterBuilderDraft } from '../draft/draft'
import type { ChoiceSet } from '../choice-set'
import { DEFAULT_SYSTEM_RULESET_ID } from '../../../primitives/ruleset'
import { ORIGIN_LANGUAGES_CHOICE_ID } from '../../../primitives/proficiency/character-creation-proficiency-rules'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function makeDraft(overrides: Partial<CharacterBuilderDraft> = {}): CharacterBuilderDraft {
  return { ...createEmptyCharacterBuilderDraft(), ...overrides }
}

function makeCompleteDraft(): CharacterBuilderDraft {
  return {
    identity: { name: 'Verna', alignment: 'ng', gender: 'female' },
    species: { speciesId: 'srd-cc-5.2.1:elf' },
    class: { classId: 'srd-cc-5.2.1:fighter', level: 1 },
    abilities: {
      method: 'standard-array',
      scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
    },
    relationshipEdges: [],
    choiceSelections: {},
    touchedStepIds: ['identity', 'species', 'class', 'abilities'],
  }
}

function makeSkillChoiceSet(overrides: Partial<ChoiceSet> = {}): ChoiceSet {
  return {
    id: 'class:srd-cc-5.2.1:fighter:class-skills',
    sourceType: 'class',
    sourceId: 'srd-cc-5.2.1:fighter',
    choiceType: 'skillProficiency',
    label: 'Choose Skills',
    min: 2,
    max: 2,
    options: [
      { id: 'srd-cc-5.2.1:athletics', label: 'Athletics' },
      { id: 'srd-cc-5.2.1:perception', label: 'Perception' },
    ],
    required: true,
    ...overrides,
  }
}

function makeLanguageChoiceSet(overrides: Partial<ChoiceSet> = {}): ChoiceSet {
  return {
    id: `ruleset:${DEFAULT_SYSTEM_RULESET_ID}:${ORIGIN_LANGUAGES_CHOICE_ID}`,
    sourceType: 'ruleset',
    sourceId: DEFAULT_SYSTEM_RULESET_ID,
    choiceType: 'language',
    label: 'Origin Languages',
    min: 2,
    max: 2,
    options: [
      { id: 'common', label: 'Common' },
      { id: 'elvish', label: 'Elvish' },
    ],
    required: true,
    ...overrides,
  }
}

function makeEquipmentChoiceSet(overrides: Partial<ChoiceSet> = {}): ChoiceSet {
  return {
    id: 'class:srd-cc-5.2.1:fighter:starting-equipment',
    sourceType: 'class',
    sourceId: 'srd-cc-5.2.1:fighter',
    choiceType: 'equipment',
    label: 'Choose Starting Equipment',
    min: 1,
    max: 1,
    options: [
      { id: 'pack-a', label: 'Pack A' },
      { id: 'pack-b', label: 'Pack B' },
    ],
    required: true,
    ...overrides,
  }
}

function makeSpellChoiceSet(overrides: Partial<ChoiceSet> = {}): ChoiceSet {
  return {
    id: 'spellcasting:srd-cc-5.2.1:wizard:cantrips',
    sourceType: 'spellcasting',
    sourceId: 'srd-cc-5.2.1:wizard',
    choiceType: 'cantrip',
    label: 'Choose Cantrips',
    min: 3,
    max: 3,
    options: [{ id: 'srd-cc-5.2.1:fire-bolt', label: 'Fire Bolt' }],
    required: true,
    ...overrides,
  }
}

// ---------------------------------------------------------------------------
// BUILDER_STEPS metadata
// ---------------------------------------------------------------------------

describe('BUILDER_STEPS', () => {
  it('contains every step id exactly once', () => {
    const ids = BUILDER_STEPS.map((s) => s.id)
    expect(ids).toEqual(CHARACTER_BUILDER_STEP_IDS)
  })

  it('every step has a non-empty label and description', () => {
    for (const step of BUILDER_STEPS) {
      expect(step.label.length, `${step.id} label`).toBeGreaterThan(0)
      expect(step.description.length, `${step.id} description`).toBeGreaterThan(0)
    }
  })

  it('is readonly and contains 9 registered steps', () => {
    expect(BUILDER_STEPS).toHaveLength(10)
  })

  it('satisfies BuilderStep shape', () => {
    const step: BuilderStep = BUILDER_STEPS[0]!
    expect(typeof step.id).toBe('string')
    expect(typeof step.label).toBe('string')
    expect(typeof step.description).toBe('string')
  })

  it('exposes compactDescription only when tighter rail copy is authored', () => {
    const connections = BUILDER_STEPS.find((step) => step.id === 'connections')
    expect(connections?.compactDescription).toBe(
      'Define important people, organizations, places, and property connected to your character.',
    )
    expect(connections?.description).toBe(
      'Define important people, organizations, places, and property connected to your character.',
    )
    expect(BUILDER_STEPS.find((step) => step.id === 'identity')?.compactDescription).toBeUndefined()
  })
})

describe('getBuilderStepCompactDescription', () => {
  it('falls back to the full step subhead when compact copy is absent', () => {
    expect(getBuilderStepCompactDescription('identity')).toBe('Gender, name, and alignment')
  })

  it('returns tighter rail copy when authored', () => {
    expect(getBuilderStepCompactDescription('connections')).toBe(
      'Define important people, organizations, places, and property connected to your character.',
    )
    expect(getBuilderStepDescription('connections')).toBe(
      'Define important people, organizations, places, and property connected to your character.',
    )
  })
})

// ---------------------------------------------------------------------------
// Choice type → step mapping
// ---------------------------------------------------------------------------

describe('choice type step mapping', () => {
  it('maps every choice type to a builder step', () => {
    for (const choiceType of CHOICE_TYPES) {
      expect(CHOICE_TYPE_STEP[choiceType]).toBeDefined()
    }
  })

  it('derives STEP_CHOICE_TYPES_BY_STEP as the inverse of CHOICE_TYPE_STEP', () => {
    for (const choiceType of CHOICE_TYPES) {
      const stepId = CHOICE_TYPE_STEP[choiceType]
      expect(STEP_CHOICE_TYPES_BY_STEP[stepId]?.has(choiceType)).toBe(true)
    }

    for (const [stepId, choiceTypes] of Object.entries(STEP_CHOICE_TYPES_BY_STEP)) {
      for (const choiceType of choiceTypes ?? []) {
        expect(CHOICE_TYPE_STEP[choiceType]).toBe(stepId)
      }
    }
  })

  it('exports choice step ids derived from the forward mapping', () => {
    expect([...CHOICE_STEP_IDS].sort()).toEqual([
      'equipment',
      'feats',
      'proficiencies',
      'species',
      'spells',
    ])
    expect(isChoiceStep('species')).toBe(true)
    expect(isChoiceStep('identity')).toBe(false)
  })

  it('routes choice sets via getChoiceSetStepId', () => {
    expect(
      getChoiceSetStepId({
        ...makeSkillChoiceSet(),
        choiceType: 'skillProficiency',
      }),
    ).toBe('proficiencies')

    expect(
      getChoiceSetStepId({
        ...makeEquipmentChoiceSet(),
        choiceType: 'equipment',
      }),
    ).toBe('equipment')
  })
})

// ---------------------------------------------------------------------------
// getBuilderStepStatus — active state
// ---------------------------------------------------------------------------

describe('getBuilderStepStatus — active', () => {
  it('returns active when the step is the currentStepId', () => {
    const draft = makeDraft({ currentStepId: 'identity' })
    expect(getBuilderStepStatus('identity', draft, null)).toBe('active')
  })

  it('active takes precedence over complete data', () => {
    const draft = makeCompleteDraft()
    draft.currentStepId = 'species'
    expect(getBuilderStepStatus('species', draft, testCharacterBuildResolution(draft, []))).toBe(
      'active',
    )
  })
})

// ---------------------------------------------------------------------------
// isBuilderStepComplete — content checks ignore navigation position
// ---------------------------------------------------------------------------

describe('isBuilderStepComplete', () => {
  it('returns true for a complete step even when it is the currentStepId', () => {
    const draft = makeDraft({
      currentStepId: 'identity',
      identity: { name: 'Verna' },
    })
    expect(isBuilderStepComplete('identity', draft, null)).toBe(true)
  })

  it('returns false for an incomplete step that is the currentStepId', () => {
    const draft = makeDraft({ currentStepId: 'identity' })
    expect(isBuilderStepComplete('identity', draft, null)).toBe(false)
  })

  it('returns false for deferred choice steps when resolvedChoiceSets is null', () => {
    expect(isBuilderStepComplete('proficiencies', makeDraft(), null)).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// getBuilderStepStatus — identity step
// ---------------------------------------------------------------------------

describe('getBuilderStepStatus — identity', () => {
  it('returns incomplete when name is missing', () => {
    expect(getBuilderStepStatus('identity', makeDraft(), null)).toBe('incomplete')
  })

  it('returns incomplete when name is whitespace only', () => {
    const draft = makeDraft({ identity: { name: '   ' } })
    expect(getBuilderStepStatus('identity', draft, null)).toBe('incomplete')
  })

  it('returns complete when name is set', () => {
    const draft = makeDraft({ identity: { name: 'Verna' } })
    expect(getBuilderStepStatus('identity', draft, null)).toBe('complete')
  })
})

// ---------------------------------------------------------------------------
// getBuilderStepStatus — species step
// ---------------------------------------------------------------------------

describe('getBuilderStepStatus — species', () => {
  it('returns incomplete when no speciesId', () => {
    expect(
      getBuilderStepStatus('species', makeDraft(), testCharacterBuildResolution(makeDraft(), [])),
    ).toBe('incomplete')
  })

  it('returns complete with speciesId and no ChoiceSets needed', () => {
    const draft = makeDraft({ species: { speciesId: 'srd-cc-5.2.1:dwarf' } })
    expect(getBuilderStepStatus('species', draft, testCharacterBuildResolution(draft, []))).toBe(
      'complete',
    )
    expect(getBuilderStepStatus('species', draft, null)).toBe('complete')
  })

  it('returns complete when optional heritage ChoiceSet is unsatisfied', () => {
    const draft = makeDraft({ species: { speciesId: 'srd-cc-5.2.1:elf' } })
    const heritageCs: ChoiceSet = {
      id: 'species:srd-cc-5.2.1:elf:heritage',
      sourceType: 'species',
      sourceId: 'srd-cc-5.2.1:elf',
      choiceType: 'trait',
      label: 'Choose Heritage',
      min: 0,
      max: 1,
      options: [{ id: 'high-elf', label: 'High Elf' }],
      required: false,
    }
    expect(
      getBuilderStepStatus('species', draft, testCharacterBuildResolution(draft, [heritageCs])),
    ).toBe('complete')
  })

  it('returns incomplete when required heritage ChoiceSet is unsatisfied', () => {
    const draft = makeDraft({ species: { speciesId: 'srd-cc-5.2.1:elf' } })
    const heritageCs: ChoiceSet = {
      id: 'species:srd-cc-5.2.1:elf:heritage',
      sourceType: 'species',
      sourceId: 'srd-cc-5.2.1:elf',
      choiceType: 'trait',
      label: 'Choose Heritage',
      min: 1,
      max: 1,
      options: [{ id: 'high-elf', label: 'High Elf' }],
      required: true,
    }
    expect(
      getBuilderStepStatus('species', draft, testCharacterBuildResolution(draft, [heritageCs])),
    ).toBe('incomplete')
  })

  it('returns complete when heritage ChoiceSet is satisfied', () => {
    const draft = makeDraft({
      species: { speciesId: 'srd-cc-5.2.1:elf' },
      choiceSelections: { 'species:srd-cc-5.2.1:elf:heritage': ['high-elf'] },
    })
    const heritageCs: ChoiceSet = {
      id: 'species:srd-cc-5.2.1:elf:heritage',
      sourceType: 'species',
      sourceId: 'srd-cc-5.2.1:elf',
      choiceType: 'trait',
      label: 'Choose Heritage',
      min: 1,
      max: 1,
      options: [{ id: 'high-elf', label: 'High Elf' }],
      required: true,
    }
    expect(
      getBuilderStepStatus('species', draft, testCharacterBuildResolution(draft, [heritageCs])),
    ).toBe('complete')
  })
})

// ---------------------------------------------------------------------------
// getBuilderStepStatus — class step
// ---------------------------------------------------------------------------

describe('getBuilderStepStatus — class', () => {
  it('returns incomplete when classId is missing', () => {
    expect(getBuilderStepStatus('class', makeDraft(), null)).toBe('incomplete')
  })

  it('returns complete when classId is set', () => {
    const draft = makeDraft({ class: { classId: 'srd-cc-5.2.1:fighter', level: 1 } })
    expect(getBuilderStepStatus('class', draft, null)).toBe('complete')
  })
})

// ---------------------------------------------------------------------------
// getBuilderStepStatus — abilities step
// ---------------------------------------------------------------------------

describe('getBuilderStepStatus — abilities', () => {
  it('returns incomplete when method is missing', () => {
    expect(getBuilderStepStatus('abilities', makeDraft(), null)).toBe('incomplete')
  })

  it('returns incomplete when some ability scores are missing', () => {
    const draft = makeDraft({
      abilities: { method: 'standard-array', scores: { str: 15, dex: 14 } },
    })
    expect(getBuilderStepStatus('abilities', draft, null)).toBe('incomplete')
  })

  it('returns complete when method and all 6 scores are set', () => {
    const draft = makeDraft({
      abilities: {
        method: 'standard-array',
        scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
      },
    })
    expect(getBuilderStepStatus('abilities', draft, null)).toBe('complete')
  })

  it('returns incomplete when standard-array scores duplicate a value', () => {
    const draft = makeDraft({
      abilities: {
        method: 'standard-array',
        scores: { str: 15, dex: 15, con: 13, int: 12, wis: 10, cha: 8 },
      },
    })
    expect(getBuilderStepStatus('abilities', draft, null)).toBe('incomplete')
  })

  it('accepts manual method', () => {
    const draft = makeDraft({
      abilities: {
        method: 'manual',
        scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      },
    })
    expect(getBuilderStepStatus('abilities', draft, null)).toBe('complete')
  })
})

// ---------------------------------------------------------------------------
// getBuilderStepStatus — choice-dependent steps (deferred / complete)
// ---------------------------------------------------------------------------

describe('getBuilderStepStatus — proficiencies', () => {
  it('returns deferred when resolvedChoiceSets is null', () => {
    expect(getBuilderStepStatus('proficiencies', makeDraft(), null)).toBe('deferred')
  })

  it('returns complete when resolver ran and no ChoiceSets for this step', () => {
    expect(
      getBuilderStepStatus(
        'proficiencies',
        makeDraft({ class: { classId: 'srd-cc-5.2.1:fighter', level: 1 } }),
        testCharacterBuildResolution(
          makeDraft({ class: { classId: 'srd-cc-5.2.1:fighter', level: 1 } }),
          [],
        ),
      ),
    ).toBe('complete')
  })

  it('returns incomplete when required ChoiceSet is unsatisfied', () => {
    const draft = makeDraft()
    expect(
      getBuilderStepStatus(
        'proficiencies',
        draft,
        testCharacterBuildResolution(draft, [makeSkillChoiceSet()]),
      ),
    ).toBe('incomplete')
  })

  it('returns complete when all required ChoiceSets are satisfied', () => {
    const draft = makeDraft({
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 },
      choiceSelections: {
        'class:srd-cc-5.2.1:fighter:class-skills': [
          'srd-cc-5.2.1:athletics',
          'srd-cc-5.2.1:perception',
        ],
      },
    })
    expect(
      getBuilderStepStatus(
        'proficiencies',
        draft,
        testCharacterBuildResolution(draft, [makeSkillChoiceSet()]),
      ),
    ).toBe('complete')
  })

  it('stays incomplete without a class even when visible language choices are satisfied', () => {
    const draft = makeDraft({
      choiceSelections: {
        [`ruleset:${DEFAULT_SYSTEM_RULESET_ID}:origin-languages`]: ['common', 'elvish'],
      },
    })

    expect(
      getBuilderStepStatus(
        'proficiencies',
        draft,
        testCharacterBuildResolution(draft, [makeLanguageChoiceSet()]),
      ),
    ).toBe('incomplete')
  })
})

describe('getBuilderStepStatus — equipment', () => {
  it('returns deferred when resolvedChoiceSets is null', () => {
    expect(getBuilderStepStatus('equipment', makeDraft(), null)).toBe('deferred')
  })

  it('returns complete when resolver ran and no equipment ChoiceSets', () => {
    expect(
      getBuilderStepStatus('equipment', makeDraft(), testCharacterBuildResolution(makeDraft(), [])),
    ).toBe('complete')
  })

  it('returns complete when equipment ChoiceSet is satisfied', () => {
    const draft = makeDraft({
      choiceSelections: { 'class:srd-cc-5.2.1:fighter:starting-equipment': ['pack-a'] },
    })
    expect(
      getBuilderStepStatus(
        'equipment',
        draft,
        testCharacterBuildResolution(draft, [makeEquipmentChoiceSet()]),
      ),
    ).toBe('complete')
  })
})

describe('getBuilderStepStatus — spells', () => {
  it('returns deferred when resolvedChoiceSets is null', () => {
    expect(getBuilderStepStatus('spells', makeDraft(), null)).toBe('deferred')
  })

  it('returns complete when resolver ran and no spell ChoiceSets (non-caster)', () => {
    expect(
      getBuilderStepStatus('spells', makeDraft(), testCharacterBuildResolution(makeDraft(), [])),
    ).toBe('complete')
  })

  it('returns incomplete when required spell ChoiceSet is unsatisfied', () => {
    expect(
      getBuilderStepStatus(
        'spells',
        makeDraft(),
        testCharacterBuildResolution(makeDraft(), [makeSpellChoiceSet()]),
      ),
    ).toBe('incomplete')
  })
})

// ---------------------------------------------------------------------------
// getBuilderStepStatus — review step
// ---------------------------------------------------------------------------

describe('getBuilderStepStatus — review', () => {
  it('returns incomplete on empty draft with null choiceSets', () => {
    // identity, species, class, abilities all incomplete → review incomplete
    expect(getBuilderStepStatus('review', makeDraft(), null)).toBe('incomplete')
  })

  it('returns complete in MVP-A when core steps done and choice steps deferred (null)', () => {
    // null → proficiencies/equipment/spells are 'deferred' (non-blocking)
    expect(getBuilderStepStatus('review', makeCompleteDraft(), null)).toBe('complete')
  })

  it('returns incomplete when one core step is incomplete', () => {
    const draft = makeCompleteDraft()
    draft.identity.name = ''
    expect(getBuilderStepStatus('review', draft, null)).toBe('incomplete')
  })

  it('returns complete when all steps (including choice steps) are complete', () => {
    const draft = makeCompleteDraft()
    draft.choiceSelections = {
      'class:srd-cc-5.2.1:fighter:class-skills': [
        'srd-cc-5.2.1:athletics',
        'srd-cc-5.2.1:perception',
      ],
      'class:srd-cc-5.2.1:fighter:starting-equipment': ['pack-a'],
    }
    const choiceSets = [makeSkillChoiceSet(), makeEquipmentChoiceSet()]
    expect(
      getBuilderStepStatus('review', draft, testCharacterBuildResolution(draft, choiceSets)),
    ).toBe('complete')
  })

  it('returns incomplete when a required choice step has unsatisfied ChoiceSets', () => {
    // skill ChoiceSet present but not satisfied
    expect(
      getBuilderStepStatus(
        'review',
        makeCompleteDraft(),
        testCharacterBuildResolution(makeCompleteDraft(), [makeSkillChoiceSet()]),
      ),
    ).toBe('incomplete')
  })
})

describe('resolveBuilderStepDescription', () => {
  const TEST_CAMPAIGN_ID = 'camp_1'

  it('returns static compact metadata for non-review steps', () => {
    const context = createCharacterBuildContext()

    expect(resolveBuilderStepDescription(context, 'identity')).toBe('Gender, name, and alignment')
  })

  it('returns compact rail copy when authored separately from the step subhead', () => {
    const context = createCharacterBuildContext()

    expect(resolveBuilderStepDescription(context, 'connections')).toBe(
      'Define important people, organizations, places, and property connected to your character.',
    )
    expect(getBuilderStepDescription('connections')).toBe(
      'Define important people, organizations, places, and property connected to your character.',
    )
  })

  it('returns variant-specific review copy for campaign invite PCs', () => {
    const context = {
      ...createCharacterBuildContext(),
      characterKind: 'pc',

      rulesScope: { type: 'campaign', campaignId: TEST_CAMPAIGN_ID, rulesetId: 'srd-cc-5.2.1' },
      ownershipTarget: { type: 'user', userId: 'user_1' },
      acquisition: {
        kind: 'campaign_pc_onboarding',
        campaignId: TEST_CAMPAIGN_ID,
      },
      playActor: { kind: 'new_pc' },
    } satisfies CampaignPcBuildContext

    expect(resolveBuilderStepDescription(context, 'review')).toBe(
      'Review and create your campaign character',
    )
  })

  it('returns variant-specific review copy for campaign NPCs', () => {
    const context = {
      ...createCharacterBuildContext({
        characterKind: 'npc',
        rulesScope: { type: 'campaign', campaignId: TEST_CAMPAIGN_ID, rulesetId: 'srd-cc-5.2.1' },
      }),
      characterKind: 'npc',
      rulesScope: { type: 'campaign', campaignId: TEST_CAMPAIGN_ID, rulesetId: 'srd-cc-5.2.1' },
      ownershipTarget: { type: 'campaign', campaignId: TEST_CAMPAIGN_ID },
      acquisition: { kind: 'campaign_npc', campaignId: TEST_CAMPAIGN_ID },
      playActor: { kind: 'npc' },
    } satisfies CampaignNpcBuildContext

    expect(resolveBuilderStepDescription(context, 'review')).toBe(
      'Review and add this NPC to your campaign',
    )
  })
})

describe('isEffectiveBuilderStep', () => {
  it('returns true when the step is in the effective flow', () => {
    const context = createCharacterBuildContext()
    const draft = makeDraft()

    expect(isEffectiveBuilderStep(context, draft, 'class')).toBe(true)
  })

  it('returns false when the step is filtered out of the effective flow', () => {
    const context = createCharacterBuildContext()
    const draft = makeDraft({ class: { classId: undefined, level: 0 } })

    expect(isEffectiveBuilderStep(context, draft, 'class')).toBe(false)
  })
})

describe('resolveEffectiveBuilderSteps', () => {
  const TEST_CAMPAIGN_ID = 'camp_1'

  it('omits Connections for standalone PC builds', () => {
    expect(
      resolveEffectiveBuilderSteps(createCharacterBuildContext(), makeDraft()).map(({ id }) => id),
    ).not.toContain('connections')
  })

  it('keeps Connections available when the campaign has no organizations', () => {
    const context = {
      ...createCharacterBuildContext({
        characterKind: 'npc',
        rulesScope: { type: 'campaign', campaignId: TEST_CAMPAIGN_ID, rulesetId: 'srd-cc-5.2.1' },
        catalog: {
          species: [],
          classes: [],
          spells: [],
          equipment: [],
          skillProficiencies: [],
          organizations: [],
          feats: [],
          languages: [],
        },
      }),
      characterKind: 'npc',
      rulesScope: { type: 'campaign', campaignId: TEST_CAMPAIGN_ID, rulesetId: 'srd-cc-5.2.1' },
      ownershipTarget: { type: 'campaign', campaignId: TEST_CAMPAIGN_ID },
      acquisition: { kind: 'campaign_npc', campaignId: TEST_CAMPAIGN_ID },
      playActor: { kind: 'npc' },
    } satisfies CampaignNpcBuildContext

    expect(resolveEffectiveBuilderSteps(context, makeDraft()).map(({ id }) => id)).toContain(
      'connections',
    )
  })

  it('inserts Connections after Identity for campaign NPC authoring', () => {
    const context = {
      ...createCharacterBuildContext({
        characterKind: 'npc',
        rulesScope: { type: 'campaign', campaignId: TEST_CAMPAIGN_ID, rulesetId: 'srd-cc-5.2.1' },
      }),
      characterKind: 'npc',
      rulesScope: { type: 'campaign', campaignId: TEST_CAMPAIGN_ID, rulesetId: 'srd-cc-5.2.1' },
      ownershipTarget: { type: 'campaign', campaignId: TEST_CAMPAIGN_ID },
      acquisition: { kind: 'campaign_npc', campaignId: TEST_CAMPAIGN_ID },
      playActor: { kind: 'npc' },
    } satisfies CampaignNpcBuildContext

    expect(
      resolveEffectiveBuilderSteps(context, makeDraft())
        .map(({ id }) => id)
        .slice(0, 3),
    ).toEqual(['identity', 'connections', 'species'])
  })

  it('keeps Connections visible for campaign NPC recovery drafts', () => {
    const context = {
      ...createCharacterBuildContext({
        characterKind: 'npc',
        rulesScope: { type: 'campaign', campaignId: TEST_CAMPAIGN_ID, rulesetId: 'srd-cc-5.2.1' },
      }),
      characterKind: 'npc',
      rulesScope: { type: 'campaign', campaignId: TEST_CAMPAIGN_ID, rulesetId: 'srd-cc-5.2.1' },
      ownershipTarget: { type: 'campaign', campaignId: TEST_CAMPAIGN_ID },
      acquisition: { kind: 'campaign_npc', campaignId: TEST_CAMPAIGN_ID },
      playActor: { kind: 'npc' },
    } satisfies CampaignNpcBuildContext
    const draft = makeDraft({
      relationshipEdges: [
        {
          id: 'edge-removed-org',
          kind: 'organizationMembership',
          characterId: '__new_character__',
          organizationId: 'removed-organization',
        },
      ],
    })

    expect(resolveEffectiveBuilderSteps(context, draft).map(({ id }) => id)).toContain(
      'connections',
    )
  })
})
