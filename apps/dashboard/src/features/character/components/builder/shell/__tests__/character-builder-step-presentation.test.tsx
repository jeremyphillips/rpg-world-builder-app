import { describe, expect, it, vi } from 'vitest'
import { FormProvider, useForm } from 'react-hook-form'

import { renderWithProviders } from '@/test/render'

import { createEmptyCharacterBuilderDraft } from '@rpg/contracts'
import { CHARACTER_BUILDER_STEP_IDS } from '@rpg/contracts/rpg/character-builder'

import * as continueRegistry from '../../../../lib/builder/builder-form-continue-registry'
import { CHARACTER_BUILDER_STEP_PRESENTATION } from '../internal/character-builder-step-presentation'
import { createCharacterBuilderHostProps } from '../../../../lib/fixtures/character-builder-fixtures'

function renderFormStep(stepId: (typeof CHARACTER_BUILDER_STEP_IDS)[number]) {
  const host = createCharacterBuilderHostProps()
  const presentation = CHARACTER_BUILDER_STEP_PRESENTATION[stepId]

  function Harness() {
    const form = useForm({ defaultValues: {} })
    return (
      <FormProvider {...form}>
        {presentation.Component({
          stepId,
          context: host.context,
          spellsById: new Map(),
          draft: createEmptyCharacterBuilderDraft(),
          preview: null,
          resolution: {
            draft: createEmptyCharacterBuilderDraft(),
            context: host.context,
            catalog: 'unavailable',
            choices: { status: 'unavailable', reason: 'catalog_unavailable' },
            loadout: { status: 'unavailable', reason: 'catalog_unavailable' },
          },
          resolvedChoiceSets: [],
          validationIssues: [],
          validationAlertHeading: 'Fix required fields',
          applyFieldPatch: () => {},
          applyChoiceSelection: () => {},
          applyEquipmentAction: () => ({
            status: 'invalid',
            issues: [{ code: 'acquisition_context_missing' }],
          }),
          onGraphChange: () => {},
          onStepComplete: () => {},
          onFormContinueValidationFailed: () => {},
          onNavigateToStep: () => {},
        })}
      </FormProvider>
    )
  }

  return renderWithProviders(<Harness />)
}

describe('CHARACTER_BUILDER_STEP_PRESENTATION', () => {
  it('covers every builder step id', () => {
    for (const stepId of CHARACTER_BUILDER_STEP_IDS) {
      expect(CHARACTER_BUILDER_STEP_PRESENTATION[stepId]).toBeDefined()
    }
  })

  it.each(
    CHARACTER_BUILDER_STEP_IDS.filter(
      (stepId) => CHARACTER_BUILDER_STEP_PRESENTATION[stepId].continue === 'form',
    ),
  )('registers a form continue handler for %s', (stepId) => {
    const registerSpy = vi.spyOn(continueRegistry, 'registerBuilderFormContinueHandler')
    try {
      renderFormStep(stepId)
      expect(registerSpy).toHaveBeenCalledWith(stepId, expect.any(Function))
    } finally {
      registerSpy.mockRestore()
    }
  })
})
