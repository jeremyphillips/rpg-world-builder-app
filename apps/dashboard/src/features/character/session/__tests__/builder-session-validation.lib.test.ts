import { describe, expect, it } from 'vitest'

import { createEmptyCharacterBuilderDraft, resolveCharacterBuild } from '@rpg/contracts'

import { createPopulatedStandaloneBuilderContextFixture } from '../../lib/fixtures/character-builder-fixtures'
import { createProficienciesStepRogueFixture } from '../../lib/proficiencies/proficiencies-step.fixtures'
import {
  BUILDER_SESSION_VALIDATION_ALERT_HEADINGS,
  builderSessionValidationAfterAdvanceFailure,
  builderSessionValidationAfterAdvanceSuccess,
  builderSessionValidationForCreateFailure,
  createBuilderSessionValidationState,
  reconcileBuilderSessionValidation,
} from '../builder-session-validation.lib'

const context = createPopulatedStandaloneBuilderContextFixture()

describe('builder-session-validation', () => {
  it('records advance failures on the current step with the default heading kind', () => {
    const {
      context: proficienciesContext,
      draft,
      resolvedChoiceSets,
    } = createProficienciesStepRogueFixture()
    const resolution = resolveCharacterBuild(draft, proficienciesContext)
    const skillChoiceSet = resolvedChoiceSets.find(
      (choiceSet) => choiceSet.choiceType === 'skillProficiency',
    )!
    const issues = [
      {
        code: 'choice_min_not_met',
        message: 'Choose more skills',
        stepId: 'proficiencies' as const,
        source: 'builder' as const,
        path: ['choiceSelections', skillChoiceSet.id],
      },
    ]

    const next = builderSessionValidationAfterAdvanceFailure(null, 'proficiencies', issues)
    expect(next.stepIds).toEqual(['proficiencies'])
    expect(next.issues).toEqual(issues)
    expect(next.alertHeading).toBe(BUILDER_SESSION_VALIDATION_ALERT_HEADINGS.stepRequired)
  })

  it('clears panel issues after a successful advance while pruning the current step id', () => {
    const prior = createBuilderSessionValidationState({
      issues: [{ code: 'identity_name_required', message: 'Name required', stepId: 'identity' }],
      stepIds: ['identity', 'species'],
    })

    const next = builderSessionValidationAfterAdvanceSuccess(prior, 'identity')
    expect(next.issues).toEqual([])
    expect(next.stepIds).toEqual(['species'])
  })

  it('prunes resolved steps and refreshes issues for the active step after draft edits', () => {
    const incompleteDraft = createEmptyCharacterBuilderDraft()
    const resolution = resolveCharacterBuild(incompleteDraft, context)
    const validation = createBuilderSessionValidationState({
      issues: [
        {
          code: 'identity_name_required',
          message: 'Name required',
          stepId: 'identity',
        },
      ],
      stepIds: ['identity', 'abilities'],
    })

    const incompleteReconciled = reconcileBuilderSessionValidation(
      validation,
      incompleteDraft,
      context,
      resolution,
    )
    expect(incompleteReconciled?.stepIds).toEqual(['identity', 'abilities'])

    const namedDraft = {
      ...incompleteDraft,
      identity: { name: 'Verna', alignment: 'ng' as const },
      currentStepId: 'identity' as const,
    }
    const namedResolution = resolveCharacterBuild(namedDraft, context)

    const reconciled = reconcileBuilderSessionValidation(
      validation,
      namedDraft,
      context,
      namedResolution,
    )
    expect(reconciled?.stepIds).toEqual(['abilities'])
    expect(reconciled?.issues).toEqual([])
  })

  it('uses the create_failure alert heading for API create failures', () => {
    const issues = [
      {
        code: 'invalid_type',
        message: 'Invalid input',
        path: 'spells.0.access',
        source: 'api' as const,
        stepId: 'spells' as const,
      },
    ]

    const next = builderSessionValidationForCreateFailure(issues)
    expect(next.alertHeading).toBe(BUILDER_SESSION_VALIDATION_ALERT_HEADINGS.createFailure)
    expect(next.issues).toEqual(issues)
    expect(next.stepIds).toEqual(['spells'])
  })
})
