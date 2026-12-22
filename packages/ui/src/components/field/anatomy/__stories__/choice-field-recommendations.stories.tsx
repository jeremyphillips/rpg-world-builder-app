import type { Meta, StoryObj } from '@storybook/react-vite'
import { z } from 'zod'

import { ChipsField } from '../../chips-field/chips-field.client'
import { SelectField } from '../../select-field/select-field'
import { FormSectionProvider } from '../../../../form/context/form-section.context'
import { Form } from '../../../../form/shells/form.client'
import type { FormItem } from '../../../../form/field-config'

const sizeOptions = [
  { value: 'tiny', label: 'Tiny' },
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
]

const languageSchema = z.object({
  languages: z.array(z.string()),
})

const languageFields: FormItem[] = [
  {
    type: 'combobox',
    name: 'languages',
    label: 'Languages',
    closedPlaceholderIntent: 'add',
    noun: { singular: 'language', plural: 'languages' },
    options: [
      { value: 'draconic', label: 'Draconic' },
      { value: 'common', label: 'Common' },
    ],
    choiceRecommendation: {
      kind: 'choice',
      source: { kind: 'for', label: 'Dragon' },
      values: ['draconic'],
    },
    choiceRecommendationActionBuilder: (projection) => ({
      sourceLabel: 'Recommended for Dragon',
      items: projection.eligible.map((entry) => ({
        id: entry.id,
        label: entry.label,
        action: {
          label: 'Add',
          ariaLabel: `Add ${entry.label}`,
          onClick: () => undefined,
        },
      })),
    }),
  },
]

const meta = {
  title: 'Forms/Choice field recommendations',
  decorators: [
    (Story) => (
      <FormSectionProvider density="comfortable">
        <button type="button" className="sr-only" id="story-submit">
          Submit
        </button>
        <div className="mx-auto flex max-w-md flex-col gap-6 p-6">
          <Story />
        </div>
      </FormSectionProvider>
    ),
  ],
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

export const SelectChipsAndCombobox: Story = {
  render: () => (
    <>
      <SelectField
        id="alignment"
        label="Alignment"
        placeholder="Choose an alignment…"
        options={[
          { value: 'lg', label: 'Lawful Good' },
          { value: 'ng', label: 'Neutral Good' },
          { value: 'cg', label: 'Chaotic Good' },
          { value: 'unaligned', label: 'Unaligned' },
        ]}
        recommendation={{
          kind: 'summary',
          text: 'Recommended for Undead — Lawful Evil, Neutral Evil, or Chaotic Evil',
        }}
      />
      <ChipsField
        id="sizes"
        label="Sizes"
        hint="Select all sizes this monster can have."
        options={sizeOptions}
        value={[]}
        onChange={() => undefined}
        recommendation={{
          kind: 'summary',
          text: 'Recommended for Humanoid — Small or Medium',
        }}
      />
      <Form
        schema={languageSchema}
        fields={languageFields}
        defaultValues={{ languages: [] }}
        onSubmit={() => undefined}
      />
    </>
  ),
}
