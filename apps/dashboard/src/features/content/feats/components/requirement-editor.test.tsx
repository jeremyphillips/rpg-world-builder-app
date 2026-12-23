import { useEffect } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'
import { FormProvider, useForm } from 'react-hook-form'
import { describe, expect, it } from 'vitest'
import {
  FieldCommitSchedulerProvider,
  FormUiProvider,
  createMemoizedFormEvaluator,
  makeResolver,
  type FormItem,
} from '@rpg/ui/form'

import { GRAPPLER } from '../fixtures'
import { createFeatFormSchema } from '../lib/feat-form-fields'
import {
  ADD_CONDITION_LABEL,
  ADD_CONDITION_SET_LABEL,
  CONDITION_SETS_HEADING,
  CONDITION_TYPE_LABEL,
  CONDITION_TYPE_PLACEHOLDER,
} from '../lib/requirement-editor-constants'
import {
  newRequirementGroup,
  requirementEditorDefaultValue,
  type PrerequisiteEditorValue,
} from '../lib/requirement-editor-form-schema'
import { prerequisiteEditorResolverFields } from '../lib/requirement-editor-resolver-fields'
import { requirementExpressionToEditor } from '../lib/requirement-editor-form-values'
import { FormSectionProvider } from '@rpg/ui/form'
import { RequirementEditor } from './requirement-editor'

function EditorShell({
  prerequisiteEditor = requirementEditorDefaultValue(),
  onReady,
}: {
  prerequisiteEditor?: PrerequisiteEditorValue
  onReady?: (trigger: () => Promise<boolean>) => void
}) {
  const resolverFields: FormItem[] = [
    { type: 'text', name: 'name', label: 'Name', required: true },
    { type: 'select', name: 'category', label: 'Category', options: [], required: true },
    ...prerequisiteEditorResolverFields(),
    { type: 'switch', name: 'repeatableAllowed', label: 'Repeatable' },
  ]
  const schema = createFeatFormSchema()
  const form = useForm({
    defaultValues: {
      name: 'Test Feat',
      category: 'general',
      prerequisiteEditor,
      repeatableAllowed: false,
    },
    resolver: makeResolver(schema, [...resolverFields]),
  })
  const evaluateFormProgressive = createMemoizedFormEvaluator(schema, [...resolverFields])

  useEffect(() => {
    onReady?.(() => form.trigger())
  }, [form, onReady])

  return (
    <FormProvider {...form}>
      <FormUiProvider
        fields={[...resolverFields]}
        evaluateFormProgressive={evaluateFormProgressive}
      >
        <FieldCommitSchedulerProvider>
          <FormSectionProvider density="compact">
            <RequirementEditor name="prerequisiteEditor" />
          </FormSectionProvider>
        </FieldCommitSchedulerProvider>
      </FormUiProvider>
    </FormProvider>
  )
}

describe('RequirementEditor', () => {
  it('renders an empty state with add condition set control', () => {
    render(<EditorShell />)

    expect(screen.getByRole('button', { name: ADD_CONDITION_SET_LABEL })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: CONDITION_SETS_HEADING })).toBeInTheDocument()
  })

  it('adds a condition set with an empty condition row', async () => {
    const user = userEvent.setup()
    render(<EditorShell />)

    await user.click(screen.getByRole('button', { name: ADD_CONDITION_SET_LABEL }))

    await waitFor(() => {
      expect(screen.getByRole('group', { name: 'Condition set 1' })).toBeInTheDocument()
    })
    expect(screen.getByLabelText(CONDITION_TYPE_LABEL)).toHaveTextContent(
      CONDITION_TYPE_PLACEHOLDER,
    )
    expect(screen.queryByLabelText(/Minimum level/i)).not.toBeInTheDocument()
  })

  it('shows condition type validation after submit when type is missing', async () => {
    let triggerValidation!: () => Promise<boolean>
    render(
      <EditorShell
        prerequisiteEditor={{ groups: [newRequirementGroup()] }}
        onReady={(trigger) => {
          triggerValidation = trigger
        }}
      />,
    )

    await triggerValidation()

    await waitFor(() => {
      expect(screen.getByText('Choose condition type.')).toBeInTheDocument()
    })
  })

  it('adds another condition within a set', async () => {
    const user = userEvent.setup()
    render(
      <EditorShell prerequisiteEditor={requirementExpressionToEditor(GRAPPLER.prerequisite)} />,
    )

    const addConditionButtons = screen.getAllByRole('button', { name: ADD_CONDITION_LABEL })
    await user.click(addConditionButtons[0]!)

    await waitFor(() => {
      expect(screen.getAllByLabelText(CONDITION_TYPE_LABEL)).toHaveLength(4)
    })
  })

  it('populates condition type selects when editing Grappler', () => {
    render(
      <EditorShell prerequisiteEditor={requirementExpressionToEditor(GRAPPLER.prerequisite)} />,
    )

    const typeSelects = screen.getAllByLabelText(CONDITION_TYPE_LABEL)
    expect(typeSelects[0]).toHaveTextContent('Character level')
    expect(typeSelects[1]).toHaveTextContent('Ability score')
    expect(typeSelects[2]).toHaveTextContent('Ability score')
  })

  it('renders ability score conditions as an inline sentence with of and is at least', () => {
    render(
      <EditorShell prerequisiteEditor={requirementExpressionToEditor(GRAPPLER.prerequisite)} />,
    )

    expect(screen.getAllByText('of')).toHaveLength(2)
    expect(screen.getAllByText('is at least')).toHaveLength(3)
  })

  it('shows AND between condition sets and OR between rows in an any set', () => {
    render(
      <EditorShell prerequisiteEditor={requirementExpressionToEditor(GRAPPLER.prerequisite)} />,
    )

    expect(screen.getAllByText('AND')).toHaveLength(1)
    expect(screen.getAllByText('OR')).toHaveLength(1)
  })

  it('does not show within-set connectors for a single condition', () => {
    render(
      <EditorShell
        prerequisiteEditor={requirementExpressionToEditor({
          kind: 'minLevel',
          level: 4,
        })}
      />,
    )

    expect(screen.queryByText('AND')).not.toBeInTheDocument()
    expect(screen.queryByText('OR')).not.toBeInTheDocument()
  })

  it('removes a condition set', async () => {
    const user = userEvent.setup()
    render(
      <EditorShell prerequisiteEditor={requirementExpressionToEditor(GRAPPLER.prerequisite)} />,
    )

    await user.click(screen.getByRole('button', { name: /Remove condition set 2/i }))

    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: /Remove condition set 2/i }),
      ).not.toBeInTheDocument()
    })
  })

  it('removes a condition row when the set has multiple conditions', async () => {
    const user = userEvent.setup()
    render(
      <EditorShell prerequisiteEditor={requirementExpressionToEditor(GRAPPLER.prerequisite)} />,
    )

    await user.click(
      screen.getByRole('button', { name: /Remove condition 2 from condition set 2/i }),
    )

    await waitFor(() => {
      expect(screen.getAllByLabelText(CONDITION_TYPE_LABEL)).toHaveLength(2)
    })
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(
      <EditorShell prerequisiteEditor={requirementExpressionToEditor(GRAPPLER.prerequisite)} />,
    )
    await expectNoAxeViolations(container)
  })
})
