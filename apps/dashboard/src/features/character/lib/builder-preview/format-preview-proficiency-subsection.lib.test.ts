import { describe, expect, it } from 'vitest'

import {
  createEmptyCharacterBuilderDraft,
  formatProficiencyChoiceEmptyMessage,
  indexCharacterBuildCatalog,
  resolutionChoiceSetStatuses,
  resolveCharacterBuild,
} from '@rpg/contracts'
import { resolveCharacterBuildPreviewFixture } from '@/test/fixtures/character-build-preview'

import { createPopulatedStandaloneBuilderContextFixture } from '../fixtures/character-builder-fixtures'
import {
  formatPreviewLanguagesSubsection,
  formatPreviewSavingThrowsSubsection,
  formatPreviewSkillsSubsection,
  PREVIEW_PENDING_ABILITY_LABEL,
  PREVIEW_SAVING_THROWS_NO_CLASS_HINT,
} from './format-preview-proficiency-subsection.lib'
import { sumProficiencyPreviewRemainingCount } from './preview-proficiency-choice-status.lib'

const context = createPopulatedStandaloneBuilderContextFixture()
const catalogIndex = indexCharacterBuildCatalog(context.catalog)

describe('formatPreviewProficiencySubsection', () => {
  it('shows pending on class saving throws when ability scores are incomplete', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 as const },
    }
    const { preview } = resolveCharacterBuildPreviewFixture(draft, context)

    expect(formatPreviewSavingThrowsSubsection(preview, true)).toEqual({
      resolvedText: `STR ${PREVIEW_PENDING_ABILITY_LABEL}, CON ${PREVIEW_PENDING_ABILITY_LABEL}`,
      emptyHint: null,
      remainingText: null,
    })
  })

  it('keeps Common visible without an empty languages hint', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: 'srd-cc-5.2.1:dwarf' },
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 as const },
      abilities: {
        method: 'standard-array' as const,
        scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
      },
    }
    const { preview, resolvedChoiceSets } = resolveCharacterBuildPreviewFixture(draft, context)
    const resolution = resolveCharacterBuild(draft, context)
    const languageChoicesRemaining = sumProficiencyPreviewRemainingCount(
      resolvedChoiceSets,
      resolutionChoiceSetStatuses(resolution),
      'language',
    )

    expect(
      formatPreviewLanguagesSubsection(preview, catalogIndex, languageChoicesRemaining),
    ).toEqual({
      resolvedText: 'Common',
      emptyHint: null,
      remainingText: `${languageChoicesRemaining} language choices remaining`,
    })
  })

  it('shows skill labels and remaining counts from choice sets', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 as const },
      choiceSelections: {
        'class:srd-cc-5.2.1:fighter:class-skills': ['srd-cc-5.2.1:athletics'],
      },
    }
    const { preview, resolvedChoiceSets } = resolveCharacterBuildPreviewFixture(draft, context)
    const resolution = resolveCharacterBuild(draft, context)
    const skillChoicesRemaining = sumProficiencyPreviewRemainingCount(
      resolvedChoiceSets,
      resolutionChoiceSetStatuses(resolution),
      'skillProficiency',
    )

    expect(formatPreviewSkillsSubsection(preview, skillChoicesRemaining)).toEqual({
      resolvedText: 'Athletics',
      emptyHint: null,
      remainingText: '1 skill choice remaining',
    })
  })

  it('shows the no-class saving throw hint', () => {
    const draft = createEmptyCharacterBuilderDraft()
    const { preview } = resolveCharacterBuildPreviewFixture(draft, context)

    expect(formatPreviewSavingThrowsSubsection(preview, false)).toEqual({
      resolvedText: null,
      emptyHint: PREVIEW_SAVING_THROWS_NO_CLASS_HINT,
      remainingText: null,
    })
  })

  it('shows the skills empty hint when no proficiencies are resolved', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 as const },
    }
    const { preview, resolvedChoiceSets } = resolveCharacterBuildPreviewFixture(draft, context)
    const resolution = resolveCharacterBuild(draft, context)

    expect(
      formatPreviewSkillsSubsection(
        preview,
        sumProficiencyPreviewRemainingCount(
          resolvedChoiceSets,
          resolutionChoiceSetStatuses(resolution),
          'skillProficiency',
        ),
      ).emptyHint,
    ).toBe(formatProficiencyChoiceEmptyMessage('skillProficiency'))
  })
})
