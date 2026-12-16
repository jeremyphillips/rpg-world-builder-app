import type { Meta, StoryObj } from '@storybook/react-vite'
import { FormItems } from '@rpg/ui/form'
import { FormProvider, useForm } from 'react-hook-form'

import { culturePersonalNameComponentsField } from '../../lib/species-culture-personal-name-components-form-fields'

function StoryWrapper({
  defaultValues = { culture: { naming: { supported: true, personalNameComponents: [] } } },
}: {
  defaultValues?: {
    culture: { naming: { supported: true; personalNameComponents: string[] } }
  }
}) {
  const form = useForm({ defaultValues })

  return (
    <FormProvider {...form}>
      <FormItems
        idPrefix="species-personal-name-components-story"
        items={[culturePersonalNameComponentsField()]}
      />
    </FormProvider>
  )
}

const meta = {
  title: 'Dashboard/Species/SpeciesPersonalNameComponentsField',
  component: StoryWrapper,
} satisfies Meta<typeof StoryWrapper>

export default meta

type Story = StoryObj<typeof meta>

export const Collapsed: Story = {}

export const Expanded: Story = {
  args: {
    defaultValues: {
      culture: { naming: { supported: true, personalNameComponents: ['family'] } },
    },
  },
}
