/**
 * @vitest-environment jsdom
 */
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  Form,
  resolveFieldErrorMessage,
  resolveNestedFieldErrorMessage,
  safeParseWithFieldErrors,
} from '@rpg/ui/form'
import { describe, expect, it } from 'vitest'

import {
  ABILITY_SCORE_MAX,
  ABILITY_SCORE_MIN,
  formatFieldMessage,
  fieldValidationMessages,
  MAX_CHARACTER_LEVEL,
} from '@rpg/contracts'

import { MINIMUM_SCORE_FIELD_LABEL, MIN_LEVEL_FIELD_LABEL } from './requirement-editor-constants'
import { requirementEditorValidationMessages } from './requirement-editor-form-messages'
import { buildFeatFields, createFeatFormSchema } from './feat-form-fields'
import { newRequirementGroup, newRequirementLeaf } from './requirement-editor-form-schema'
import { featCreateDefaultValues } from './feat-form-values'

describe('feat prerequisite editor validation integration', () => {
  it('shows condition type copy on publish submit with full feat field tree', async () => {
    const user = userEvent.setup()
    const ctx = { campaignId: 'campaign-1', mode: 'create' as const, options: {} }
    const typePath = 'prerequisiteEditor.groups.0.requirements.0.type'

    render(
      <Form
        schema={createFeatFormSchema()}
        fields={buildFeatFields(ctx)}
        defaultValues={{
          ...featCreateDefaultValues,
          name: 'Test Feat',
          category: 'general',
          prerequisiteEditor: { groups: [newRequirementGroup()] },
        }}
        onSubmit={() => undefined}
        footer={(form) => {
          const parsed = safeParseWithFieldErrors(
            createFeatFormSchema(),
            form.getValues(),
            buildFeatFields(ctx),
          )
          return (
            <>
              <div data-testid="values-probe">
                {JSON.stringify(form.getValues('prerequisiteEditor'))}
              </div>
              <div data-testid="parse-probe">
                {parsed.success ? 'ok' : parsed.error.issues.length.toString()}
              </div>
              <div data-testid="error-probe">
                {resolveFieldErrorMessage(
                  resolveNestedFieldErrorMessage(form.formState.errors, typePath),
                ) ?? 'none'}
              </div>
              <button type="submit" data-testid="submit">
                Publish
              </button>
            </>
          )
        }}
      />,
    )

    await user.click(screen.getByTestId('submit'))

    await waitFor(() => {
      expect(screen.getByTestId('error-probe').textContent).toBe('Choose condition type.')
      expect(screen.getAllByText('Choose condition type.')).toHaveLength(2)
    })
  })

  it('shows ability copy on publish submit when ability minimum has no ability', async () => {
    const user = userEvent.setup()
    const ctx = { campaignId: 'campaign-1', mode: 'create' as const, options: {} }
    const abilityPath = 'prerequisiteEditor.groups.0.requirements.0.ability'

    render(
      <Form
        schema={createFeatFormSchema()}
        fields={buildFeatFields(ctx)}
        defaultValues={{
          ...featCreateDefaultValues,
          name: 'Test Feat',
          category: 'general',
          prerequisiteEditor: {
            groups: [
              {
                ...newRequirementGroup(),
                requirements: [newRequirementLeaf('abilityMinimum')],
              },
            ],
          },
        }}
        onSubmit={() => undefined}
        footer={(form) => {
          const parsed = safeParseWithFieldErrors(
            createFeatFormSchema(),
            form.getValues(),
            buildFeatFields(ctx),
          )
          return (
            <>
              <div data-testid="error-probe">
                {resolveFieldErrorMessage(
                  resolveNestedFieldErrorMessage(form.formState.errors, abilityPath),
                ) ?? 'none'}
              </div>
              <button type="submit" data-testid="submit">
                Publish
              </button>
              <span data-testid="parse-issues">
                {parsed.success ? 'ok' : parsed.error.issues.length.toString()}
              </span>
            </>
          )
        }}
      />,
    )

    await user.click(screen.getByTestId('submit'))

    await waitFor(() => {
      expect(screen.getByTestId('error-probe').textContent).toBe('Choose ability.')
    })
  })

  it('reveals min-level required copy beside the level operand when blank on blur', async () => {
    const user = userEvent.setup()
    const ctx = { campaignId: 'campaign-1', mode: 'create' as const, options: {} }

    render(
      <Form
        schema={createFeatFormSchema()}
        fields={buildFeatFields(ctx)}
        defaultValues={{
          ...featCreateDefaultValues,
          name: 'Test Feat',
          category: 'general',
          prerequisiteEditor: {
            groups: [
              {
                ...newRequirementGroup(),
                requirements: [newRequirementLeaf('minLevel')],
              },
            ],
          },
        }}
        onSubmit={() => undefined}
      />,
    )

    const levelInput = screen.getByLabelText(MIN_LEVEL_FIELD_LABEL)
    await user.clear(levelInput)
    await user.tab()

    await waitFor(() => {
      expect(
        screen.getByText(
          formatFieldMessage(requirementEditorValidationMessages.minLevelRequired()),
        ),
      ).toBeInTheDocument()
    })
    expect(
      screen.queryByText(
        formatFieldMessage(
          fieldValidationMessages.maxNumber({
            label: MIN_LEVEL_FIELD_LABEL,
            max: MAX_CHARACTER_LEVEL,
          }),
        ),
      ),
    ).not.toBeInTheDocument()
    expect(levelInput).toHaveAttribute('aria-invalid', 'true')
  })

  it('reveals min-level range copy beside the level operand after blur', async () => {
    const user = userEvent.setup()
    const ctx = { campaignId: 'campaign-1', mode: 'create' as const, options: {} }

    render(
      <Form
        schema={createFeatFormSchema()}
        fields={buildFeatFields(ctx)}
        defaultValues={{
          ...featCreateDefaultValues,
          name: 'Test Feat',
          category: 'general',
          prerequisiteEditor: {
            groups: [
              {
                ...newRequirementGroup(),
                requirements: [newRequirementLeaf('minLevel')],
              },
            ],
          },
        }}
        onSubmit={() => undefined}
      />,
    )

    const levelInput = screen.getByLabelText(MIN_LEVEL_FIELD_LABEL)
    await user.clear(levelInput)
    await user.type(levelInput, '9999')
    await user.tab()

    await waitFor(() => {
      expect(
        screen.getByText(
          formatFieldMessage(
            fieldValidationMessages.maxNumber({
              label: MIN_LEVEL_FIELD_LABEL,
              max: MAX_CHARACTER_LEVEL,
            }),
          ),
        ),
      ).toBeInTheDocument()
    })
    expect(levelInput).toHaveAttribute('aria-invalid', 'true')
  })

  it('recovers a min-level operand after correction and commits exactly once on Enter blur', async () => {
    const user = userEvent.setup()
    const ctx = { campaignId: 'campaign-1', mode: 'create' as const, options: {} }
    const levelPath = 'prerequisiteEditor.groups.0.requirements.0.level'

    render(
      <Form
        schema={createFeatFormSchema()}
        fields={buildFeatFields(ctx)}
        defaultValues={{
          ...featCreateDefaultValues,
          name: 'Test Feat',
          category: 'general',
          prerequisiteEditor: {
            groups: [
              {
                ...newRequirementGroup(),
                requirements: [newRequirementLeaf('minLevel')],
              },
            ],
          },
        }}
        onSubmit={() => undefined}
        footer={(form) => (
          <div data-testid="level-error">
            {resolveFieldErrorMessage(
              resolveNestedFieldErrorMessage(form.formState.errors, levelPath),
            ) ?? 'none'}
          </div>
        )}
      />,
    )

    const levelInput = screen.getByLabelText(MIN_LEVEL_FIELD_LABEL)
    await user.clear(levelInput)
    await user.type(levelInput, '2.5')
    await user.tab()

    await waitFor(() => {
      expect(screen.getByTestId('level-error').textContent).toContain('whole number')
    })

    await user.click(levelInput)
    await user.clear(levelInput)
    await user.type(levelInput, '5')
    await user.keyboard('{Enter}')

    await waitFor(() => {
      expect(screen.getByTestId('level-error').textContent).toBe('none')
    })
    expect(levelInput).toHaveValue(5)
  })

  it('reveals ability-minimum range copy beside the minimum-score operand after blur', async () => {
    const user = userEvent.setup()
    const ctx = { campaignId: 'campaign-1', mode: 'create' as const, options: {} }

    render(
      <Form
        schema={createFeatFormSchema()}
        fields={buildFeatFields(ctx)}
        defaultValues={{
          ...featCreateDefaultValues,
          name: 'Test Feat',
          category: 'general',
          prerequisiteEditor: {
            groups: [
              {
                ...newRequirementGroup(),
                requirements: [{ ...newRequirementLeaf('abilityMinimum'), ability: 'str' }],
              },
            ],
          },
        }}
        onSubmit={() => undefined}
      />,
    )

    const minimumInput = screen.getByLabelText(MINIMUM_SCORE_FIELD_LABEL)
    await user.clear(minimumInput)
    await user.type(minimumInput, '9999')
    await user.tab()

    await waitFor(() => {
      expect(
        screen.getByText(
          formatFieldMessage(
            requirementEditorValidationMessages.abilityMinimumRange({
              min: ABILITY_SCORE_MIN,
              max: ABILITY_SCORE_MAX,
            }),
          ),
        ),
      ).toBeInTheDocument()
    })
    expect(minimumInput).toHaveAttribute('aria-invalid', 'true')
  })

  it('reveals required copy beside the minimum-score operand when blank on blur', async () => {
    const user = userEvent.setup()
    const ctx = { campaignId: 'campaign-1', mode: 'create' as const, options: {} }

    render(
      <Form
        schema={createFeatFormSchema()}
        fields={buildFeatFields(ctx)}
        defaultValues={{
          ...featCreateDefaultValues,
          name: 'Test Feat',
          category: 'general',
          prerequisiteEditor: {
            groups: [
              {
                ...newRequirementGroup(),
                requirements: [{ ...newRequirementLeaf('abilityMinimum'), ability: 'str' }],
              },
            ],
          },
        }}
        onSubmit={() => undefined}
      />,
    )

    const minimumInput = screen.getByLabelText(MINIMUM_SCORE_FIELD_LABEL)
    await user.clear(minimumInput)
    await user.tab()

    await waitFor(() => {
      expect(
        screen.getByText(
          formatFieldMessage(
            fieldValidationMessages.requiredText({ label: MINIMUM_SCORE_FIELD_LABEL }),
          ),
        ),
      ).toBeInTheDocument()
    })
    expect(minimumInput).toHaveAttribute('aria-invalid', 'true')
  })

  it('recovers an ability-minimum operand after correction and commits exactly once on Enter blur', async () => {
    const user = userEvent.setup()
    const ctx = { campaignId: 'campaign-1', mode: 'create' as const, options: {} }
    const minimumPath = 'prerequisiteEditor.groups.0.requirements.0.minimum'

    render(
      <Form
        schema={createFeatFormSchema()}
        fields={buildFeatFields(ctx)}
        defaultValues={{
          ...featCreateDefaultValues,
          name: 'Test Feat',
          category: 'general',
          prerequisiteEditor: {
            groups: [
              {
                ...newRequirementGroup(),
                requirements: [
                  { ...newRequirementLeaf('abilityMinimum'), ability: 'str', minimum: 10 },
                ],
              },
            ],
          },
        }}
        onSubmit={() => undefined}
        footer={(form) => (
          <div data-testid="minimum-error">
            {resolveFieldErrorMessage(
              resolveNestedFieldErrorMessage(form.formState.errors, minimumPath),
            ) ?? 'none'}
          </div>
        )}
      />,
    )

    const minimumInput = screen.getByLabelText(MINIMUM_SCORE_FIELD_LABEL)
    await user.clear(minimumInput)
    await user.type(minimumInput, '2.5')
    await user.tab()

    await waitFor(() => {
      expect(screen.getByTestId('minimum-error').textContent).toContain('whole number')
    })

    await user.click(minimumInput)
    await user.clear(minimumInput)
    await user.type(minimumInput, '14')
    await user.keyboard('{Enter}')

    await waitFor(() => {
      expect(screen.getByTestId('minimum-error').textContent).toBe('none')
    })
    expect(minimumInput).toHaveValue(14)
  })

  it('restores the committed ability minimum on Escape without surfacing an error', async () => {
    const user = userEvent.setup()
    const ctx = { campaignId: 'campaign-1', mode: 'create' as const, options: {} }

    render(
      <Form
        schema={createFeatFormSchema()}
        fields={buildFeatFields(ctx)}
        defaultValues={{
          ...featCreateDefaultValues,
          name: 'Test Feat',
          category: 'general',
          prerequisiteEditor: {
            groups: [
              {
                ...newRequirementGroup(),
                requirements: [
                  { ...newRequirementLeaf('abilityMinimum'), ability: 'str', minimum: 13 },
                ],
              },
            ],
          },
        }}
        onSubmit={() => undefined}
      />,
    )

    const minimumInput = screen.getByLabelText(MINIMUM_SCORE_FIELD_LABEL)
    await user.clear(minimumInput)
    await user.type(minimumInput, '18')
    await user.keyboard('{Escape}')

    expect(minimumInput).toHaveValue(13)
  })

  it('restores the committed min level on Escape without surfacing an error', async () => {
    const user = userEvent.setup()
    const ctx = { campaignId: 'campaign-1', mode: 'create' as const, options: {} }

    render(
      <Form
        schema={createFeatFormSchema()}
        fields={buildFeatFields(ctx)}
        defaultValues={{
          ...featCreateDefaultValues,
          name: 'Test Feat',
          category: 'general',
          prerequisiteEditor: {
            groups: [
              {
                ...newRequirementGroup(),
                requirements: [{ ...newRequirementLeaf('minLevel'), level: 4 }],
              },
            ],
          },
        }}
        onSubmit={() => undefined}
      />,
    )

    const levelInput = screen.getByLabelText(MIN_LEVEL_FIELD_LABEL)
    await user.clear(levelInput)
    await user.type(levelInput, '99')
    await user.keyboard('{Escape}')

    expect(levelInput).toHaveValue(4)
  })
})
