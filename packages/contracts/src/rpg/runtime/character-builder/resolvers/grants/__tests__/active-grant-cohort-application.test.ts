import { describe, expect, it } from 'vitest'

import type { CharacterClass } from '../../../../../content/classes/class'
import type { Species } from '../../../../../content/species'
import { ORIGIN_LANGUAGES_CHOICE_ID } from '../../../../../primitives/proficiency/character-creation-proficiency-rules'
import { applyBuilderGraphChange } from '../../../draft/apply-builder-graph-change'
import { pruneInvalidBuilderSelections } from '../../../draft/prune-invalid-builder-selections'
import { createEmptyCharacterBuilderDraft } from '../../../draft/draft'
import {
  assembleCharacterBuildSheet,
  CharacterBuildFinalizationError,
} from '../../../finalize/finalize'
import { finalizeNpcCharacterBuild } from '../../../finalize/finalize-npc'
import { buildCharacterPreviewFromResolution } from '../../../preview/preview'
import { resolveCharacterBuild } from '../../../resolution/resolve-character-build'
import { resolveReviewBlockingSummary } from '../../../readiness/resolve-review-blocking-summary'
import { validateCharacterBuild } from '../../../validate/validate-character-build'
import {
  assembleGrantedSpells,
  mergeCharacterSpellEntries,
} from '../../../assembly/assemble-granted-spells'
import {
  builderTestCatalog,
  builderTestLanguages,
  createCharacterBuildContext,
  dwarfSpecies,
  storedFighter,
} from '../../../__tests__/fixtures/test-fixtures'
import {
  proficiencyTestCatalog,
  stealthSkill,
  acrobaticsSkill,
} from '../../../__tests__/fixtures/proficiency-test-fixtures'
import { indexCharacterBuildCatalog, type CharacterBuildCatalog } from '../../../context'
import { resolveClassFeatureGrantChoiceSets } from '../../class/resolve-class-feature-grant-choice-sets'
import { resolveChoiceSetsFromActiveCohort } from '../active-grant-choice-sets'
import { collectActiveCharacterGrants } from '../collect-active-character-grants'

const languageClass = {
  ...proficiencyTestCatalog.classes[0]!,
  features: [
    {
      id: 'language-training',
      name: 'Language Training',
      level: 1,
      kind: 'custom' as const,
      grantGroups: [
        {
          grants: [
            { id: 'common-fixed', kind: 'languages' as const, languageIds: ['common'] },
            {
              id: 'bonus-language',
              kind: 'languageChoice' as const,
              choose: 1,
              from: ['elvish', 'dwarvish'],
            },
          ],
        },
      ],
    },
  ],
} satisfies CharacterClass

const grantCatalog: CharacterBuildCatalog = {
  ...proficiencyTestCatalog,
  species: [dwarfSpecies],
  classes: [languageClass, storedFighter],
}

function completeDraftForGrantCatalog(
  overrides: { choiceSelections?: Record<string, string[]> } = {},
) {
  return {
    ...createEmptyCharacterBuilderDraft(),
    identity: {
      name: 'Verna',
      alignment: 'ng' as const,
      gender: 'female' as const,
      narrative: { backstory: 'Fixture' },
    },
    species: { speciesId: dwarfSpecies.id },
    class: { classId: languageClass.id, level: 1 },
    abilities: {
      method: 'standard-array' as const,
      scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
    },
    choiceSelections: {
      'class:srd-cc-5.2.1:rogue:class-skills': [stealthSkill.id, acrobaticsSkill.id],
      [`ruleset:srd-cc-5.2.1:${ORIGIN_LANGUAGES_CHOICE_ID}`]: ['elvish', 'dwarvish'],
      ...overrides.choiceSelections,
    },
  }
}

function bonusLanguageChoiceSetId(draft: ReturnType<typeof completeDraftForGrantCatalog>) {
  const catalogIndex = indexCharacterBuildCatalog(grantCatalog)
  const choice = resolveClassFeatureGrantChoiceSets(draft, catalogIndex).find((row) =>
    row.id.endsWith(':grant:bonus-language'),
  )
  if (!choice) throw new Error('expected bonus-language grant choice set')
  return choice.id
}

describe('active grant cohort application boundaries', () => {
  it('blocks finalSubmit and finalize when a required cohort grant choice is missing', () => {
    const context = createCharacterBuildContext({ catalog: grantCatalog })
    const draft = completeDraftForGrantCatalog()
    const resolution = resolveCharacterBuild(draft, context)
    const bonusLanguageId = bonusLanguageChoiceSetId(draft)

    const validation = validateCharacterBuild(draft, context, 'finalSubmit', { resolution })
    expect(validation.ok).toBe(false)
    expect(
      validation.issues.some(
        (issue) => issue.code === 'choice_set_unsatisfied' && issue.choiceSetId === bonusLanguageId,
      ),
    ).toBe(true)

    const preview = buildCharacterPreviewFromResolution(resolution)
    expect(preview.unresolvedChoiceSetIds).toContain(bonusLanguageId)

    expect(() => assembleCharacterBuildSheet(draft, context)).toThrow(
      CharacterBuildFinalizationError,
    )
  })

  it('clears ineligible grant selections when the cohort source is removed and surfaces the loss', () => {
    const context = createCharacterBuildContext({ catalog: grantCatalog })
    const bonusLanguageId = bonusLanguageChoiceSetId(completeDraftForGrantCatalog())
    const draft = completeDraftForGrantCatalog({
      choiceSelections: {
        [bonusLanguageId]: ['elvish'],
      },
    })

    const graphChange = applyBuilderGraphChange(draft, context, {
      type: 'setClass',
      classId: storedFighter.id,
    })
    expect(graphChange.status === 'committed' || graphChange.status === 'proposal').toBe(true)
    const nextDraft =
      graphChange.status === 'committed'
        ? graphChange.draft
        : graphChange.status === 'proposal'
          ? graphChange.proposal.nextDraft
          : draft

    expect(nextDraft.choiceSelections[bonusLanguageId]).toBeUndefined()

    const removedFromGraph =
      graphChange.status === 'proposal'
        ? graphChange.proposal.removed
        : graphChange.status === 'committed'
          ? []
          : []
    expect(
      removedFromGraph.some(
        (entry) =>
          entry.choiceSetId === bonusLanguageId && entry.reason === 'choice_set_unavailable',
      ) || nextDraft.choiceSelections[bonusLanguageId] === undefined,
    ).toBe(true)

    const fighterResolution = resolveCharacterBuild(nextDraft, context)
    const staleValidation = validateCharacterBuild(nextDraft, context, 'finalSubmit', {
      resolution: fighterResolution,
    })
    expect(staleValidation.issues.some((issue) => issue.code === 'choice_selection_stale')).toBe(
      false,
    )

    const blocking = resolveReviewBlockingSummary(
      nextDraft,
      context,
      fighterResolution,
      staleValidation.issues,
    )
    expect(
      blocking.requiredItems.some(
        (item) => item.kind === 'choiceSet' && item.id === bonusLanguageId,
      ),
    ).toBe(false)
  })

  it('blocks finalSubmit when stale grant selections remain after eligibility loss', () => {
    const context = createCharacterBuildContext({ catalog: grantCatalog })
    const bonusLanguageId = bonusLanguageChoiceSetId(completeDraftForGrantCatalog())
    const draft = completeDraftForGrantCatalog({
      choiceSelections: {
        [bonusLanguageId]: ['elvish'],
      },
    })

    const fighterDraft = { ...draft, class: { classId: storedFighter.id, level: 1 } }
    const validation = validateCharacterBuild(fighterDraft, context, 'finalSubmit')

    expect(validation.ok).toBe(false)
    expect(validation.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'choice_selection_stale',
          path: `choiceSelections.${bonusLanguageId}`,
        }),
      ]),
    )
  })

  it('retains distinct casting entitlements for duplicate spell grant rows', () => {
    const spellId = 'srd-cc-5.2.1:bless'
    const spellHostClass = {
      ...languageClass,
      features: [
        {
          kind: 'custom' as const,
          id: 'language-training',
          name: 'Language Training',
          level: 1,
          grantGroups: [
            {
              grants: [
                {
                  id: 'innate-bless',
                  kind: 'spells' as const,
                  ability: 'wis' as const,
                  casting: {
                    mode: 'free_cast' as const,
                    limitedUse: {
                      kind: 'uses' as const,
                      count: { kind: 'fixed' as const, value: 1 },
                      recovery: { minimumRest: 'long' as const },
                    },
                  },
                  spellIds: [spellId],
                },
                {
                  id: 'ritual-bless',
                  kind: 'spells' as const,
                  ability: 'wis' as const,
                  casting: {
                    mode: 'free_cast' as const,
                    allowsSlotCasting: true,
                    limitedUse: {
                      kind: 'uses' as const,
                      count: { kind: 'fixed' as const, value: 1 },
                      recovery: { minimumRest: 'short' as const },
                    },
                  },
                  spellIds: [spellId],
                },
              ],
            },
          ],
        },
      ],
    } satisfies CharacterClass

    const spellCatalog: CharacterBuildCatalog = {
      ...grantCatalog,
      classes: [spellHostClass],
      spells: [{ id: spellId, slug: 'bless', name: 'Bless' } as never],
    }
    const catalogIndex = indexCharacterBuildCatalog(spellCatalog)
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: spellHostClass.id, level: 1 },
      species: { speciesId: dwarfSpecies.id },
    }

    const granted = assembleGrantedSpells(
      draft,
      catalogIndex,
      catalogIndex.classes.get(spellHostClass.id)!,
    )
    const merged = mergeCharacterSpellEntries([], granted)

    expect(merged).toHaveLength(1)
    expect(merged[0]?.castingEntitlements).toHaveLength(2)
    expect(merged[0]?.castingEntitlements?.map((row) => row.source.grantRowId)).toEqual([
      'innate-bless',
      'ritual-bless',
    ])
    expect(merged[0]?.sources?.map((row) => row.grantRowId)).toEqual([
      'innate-bless',
      'ritual-bless',
    ])
  })
})

describe('active grant cohort catalog rebuild', () => {
  const polyglotSpecies = {
    ...dwarfSpecies,
    traits: [
      {
        kind: 'custom' as const,
        id: 'polyglot',
        name: 'Polyglot',
        grantGroups: [
          {
            grants: [
              {
                id: 'pick-lang',
                kind: 'languageChoice' as const,
                choose: 1,
                from: ['elvish'],
              },
            ],
          },
        ],
      },
    ],
  } satisfies Species

  const polyglotSpeciesUnavailable = {
    ...polyglotSpecies,
    traits: [{ ...polyglotSpecies.traits[0]!, available: false }],
  } satisfies Species

  it('drops unavailable trait grant choices on rebuild and requires re-validation', () => {
    const catalog = {
      ...builderTestCatalog,
      species: [polyglotSpecies],
      languages: [...builderTestLanguages],
    }
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: polyglotSpecies.id },
      class: { classId: storedFighter.id, level: 1 },
    }
    const cohort = collectActiveCharacterGrants({
      draft,
      catalogIndex: indexCharacterBuildCatalog(catalog),
    })
    const choiceId = resolveChoiceSetsFromActiveCohort(
      cohort,
      indexCharacterBuildCatalog(catalog),
    )[0]!.id
    draft.choiceSelections[choiceId] = ['elvish']

    const rebuiltContext = createCharacterBuildContext({
      catalog: { ...catalog, species: [polyglotSpeciesUnavailable] },
    })
    const pruned = pruneInvalidBuilderSelections(draft, rebuiltContext)

    expect(pruned.nextDraft.choiceSelections[choiceId]).toBeUndefined()
    expect(pruned.removedSelections).toEqual([
      expect.objectContaining({
        choiceSetId: choiceId,
        reason: 'choice_set_unavailable',
      }),
    ])
  })
})

describe('cohort grantRowId on finalize persist path', () => {
  it('persists cohort grantRowId through NPC finalize', () => {
    const context = createCharacterBuildContext({ catalog: grantCatalog })
    const bonusLanguageId = bonusLanguageChoiceSetId(completeDraftForGrantCatalog())
    const draft = completeDraftForGrantCatalog({
      choiceSelections: { [bonusLanguageId]: ['elvish'] },
    })

    const input = finalizeNpcCharacterBuild(draft, context)

    expect(input.proficiencies.languages).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          language: 'common',
          sources: expect.arrayContaining([
            expect.objectContaining({
              kind: 'classFeature',
              grantId: 'language-training',
              grantRowId: 'common-fixed',
            }),
          ]),
        }),
      ]),
    )
  })
})
