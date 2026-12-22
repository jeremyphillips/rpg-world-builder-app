import type { Meta, StoryObj } from '@storybook/react-vite'
import { useMemo } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { z } from 'zod'
import {
  createMemoizedFormEvaluator,
  FieldCommitSchedulerProvider,
  FormSectionProvider,
  FormUiProvider,
} from '@rpg/ui/form'

import { GRAPPLER } from '../fixtures'
import {
  requirementEditorDefaultValue,
  type PrerequisiteEditorValue,
} from '../lib/requirement-editor-form-schema'
import { requirementExpressionToEditor } from '../lib/requirement-editor-form-values'
import { prerequisiteEditorResolverFields } from '../lib/requirement-editor-resolver-fields'
import { RequirementEditor } from './requirement-editor'

const storyFields = prerequisiteEditorResolverFields()
const storySchema = z.object({ prerequisiteEditor: z.any() })

const meta = {
  title: 'Content/RequirementEditor',
  parameters: { layout: 'padded' },
} satisfies Meta

export default meta
type Story = StoryObj

function EditorStory({
  prerequisiteEditor = requirementEditorDefaultValue(),
  density,
}: {
  prerequisiteEditor?: PrerequisiteEditorValue
  density?: 'comfortable'
}) {
  const form = useForm({ defaultValues: { prerequisiteEditor } })
  const evaluateFormProgressive = useMemo(
    () => createMemoizedFormEvaluator(storySchema, storyFields),
    [],
  )
  return (
    <FormProvider {...form}>
      <FormUiProvider fields={storyFields} evaluateFormProgressive={evaluateFormProgressive}>
        <FieldCommitSchedulerProvider>
          <FormSectionProvider density={density ?? 'compact'}>
            <RequirementEditor name="prerequisiteEditor" />
          </FormSectionProvider>
        </FieldCommitSchedulerProvider>
      </FormUiProvider>
    </FormProvider>
  )
}

export const Empty: Story = {
  render: () => <EditorStory />,
}

export const Grappler: Story = {
  render: () => (
    <EditorStory prerequisiteEditor={requirementExpressionToEditor(GRAPPLER.prerequisite)} />
  ),
}

export const SpellRecall: Story = {
  render: () => (
    <EditorStory
      prerequisiteEditor={requirementExpressionToEditor({
        kind: 'all',
        requirements: [{ kind: 'minLevel', level: 19 }, { kind: 'spellcasting' }],
      })}
    />
  ),
}

export const MediumScale: Story = {
  render: () => (
    <EditorStory
      density="comfortable"
      prerequisiteEditor={requirementExpressionToEditor(GRAPPLER.prerequisite)}
    />
  ),
}
