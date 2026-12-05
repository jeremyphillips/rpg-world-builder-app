import type { Meta, StoryObj } from '@storybook/react-vite'
import { FormProvider, useForm } from 'react-hook-form'

import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import { SpeciesHeritageTab } from '../species-heritage-tab'

const meta = {
  title: 'Content/Species/SpeciesHeritageTab',
  component: SpeciesHeritageTab,
  parameters: { layout: 'padded' },
  args: { formCtx: {} },
} satisfies Meta<typeof SpeciesHeritageTab>

export default meta
type Story = StoryObj<typeof meta>

function TabStory({
  heritage,
  entityCatalogLayer,
}: {
  heritage?: Record<string, unknown>
  entityCatalogLayer?: ContentFormCtx['entityCatalogLayer']
}) {
  const form = useForm({ defaultValues: { heritage } })
  return (
    <FormProvider {...form}>
      <SpeciesHeritageTab formCtx={{ entityCatalogLayer }} />
    </FormProvider>
  )
}

export const Empty: Story = {
  render: () => <TabStory />,
}

export const HomebrewWithHeritage: Story = {
  render: () => (
    <TabStory
      entityCatalogLayer="homebrew"
      heritage={{
        id: 'hc1',
        name: 'Draconic Ancestry',
        description: '<p>Choose your draconic heritage.</p>',
        options: [
          {
            id: 'o1',
            name: 'Breath Weapon',
            description: '<p>Exhale destructive energy.</p>',
            grantGroups: [],
          },
          {
            id: 'o2',
            name: 'Damage Resistance',
            description: '',
            grantGroups: [],
          },
        ],
      }}
    />
  ),
}

export const SystemSpeciesLockedHeritage: Story = {
  render: () => (
    <TabStory
      entityCatalogLayer="system"
      heritage={{
        id: 'hc1',
        name: 'Draconic Ancestry',
        description: '',
        options: [
          { id: 'o1', name: 'Breath Weapon', description: '', grantGroups: [] },
          { id: 'o2', name: 'Damage Resistance', description: '', grantGroups: [] },
        ],
      }}
    />
  ),
}
