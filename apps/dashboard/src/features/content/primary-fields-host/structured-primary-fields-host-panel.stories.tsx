import type { Meta, StoryObj } from '@storybook/react-vite'
import { FormProvider, useForm } from 'react-hook-form'

import { StructuredPrimaryFieldsHostPanel } from './structured-primary-fields-host-panel'

function PrimaryFieldsHostStory({
  spellPicker,
}: {
  spellPicker?: { enabled: boolean; catalog: undefined }
}) {
  const form = useForm({
    defaultValues: { actions: [{ notes: '', spells: [] }] },
  })

  return (
    <FormProvider {...form}>
      <StructuredPrimaryFieldsHostPanel namePrefix="actions.0" spellPicker={spellPicker}>
        <div className="rounded-md border border-border bg-muted p-4 text-style-caption">
          Domain-owned primary <code>FormItems</code> render here.
        </div>
      </StructuredPrimaryFieldsHostPanel>
    </FormProvider>
  )
}

const meta = {
  title: 'Content/StructuredPrimaryFieldsHostPanel',
  component: StructuredPrimaryFieldsHostPanel,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof StructuredPrimaryFieldsHostPanel>

export default meta

type Story = StoryObj<typeof meta>

export const WithoutSpellPicker: Story = {
  args: { namePrefix: 'actions.0', children: null },
  render: () => <PrimaryFieldsHostStory />,
}

export const WithSpellPickerEnabled: Story = {
  args: { namePrefix: 'actions.0', children: null },
  render: () => <PrimaryFieldsHostStory spellPicker={{ enabled: true, catalog: undefined }} />,
}

export const WithSpellPickerDisabled: Story = {
  args: { namePrefix: 'actions.0', children: null },
  render: () => <PrimaryFieldsHostStory spellPicker={{ enabled: false, catalog: undefined }} />,
}
