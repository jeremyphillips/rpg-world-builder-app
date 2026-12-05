import type { Meta, StoryObj } from '@storybook/react-vite'
import { FormProvider, useForm } from 'react-hook-form'

import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import { ClassFeaturesTab } from './class-features-tab'

const meta = {
  title: 'Content/Classes/ClassFeaturesTab',
  component: ClassFeaturesTab,
  parameters: { layout: 'padded' },
  args: { formCtx: {} },
} satisfies Meta<typeof ClassFeaturesTab>

export default meta
type Story = StoryObj<typeof meta>

function TabStory({
  features = [] as Array<Record<string, unknown>>,
  entityCatalogLayer,
}: {
  features?: Array<Record<string, unknown>>
  entityCatalogLayer?: ContentFormCtx['entityCatalogLayer']
}) {
  const form = useForm({ defaultValues: { features } })
  return (
    <FormProvider {...form}>
      <ClassFeaturesTab formCtx={{ entityCatalogLayer }} />
    </FormProvider>
  )
}

export const Empty: Story = {
  render: () => <TabStory />,
}

export const HomebrewWithFeatures: Story = {
  render: () => (
    <TabStory
      entityCatalogLayer="homebrew"
      features={[
        {
          id: 'f1',
          level: 1,
          name: 'Rage',
          description: '<p>Bonus action fury.</p>',
          grantGroups: [],
        },
        { id: 'f2', level: 1, name: 'Unarmored Defense', description: '', grantGroups: [] },
        { id: 'f3', level: 2, name: 'Reckless Attack', description: '', grantGroups: [] },
      ]}
    />
  ),
}

export const SystemClassLockedFeatures: Story = {
  render: () => (
    <TabStory
      entityCatalogLayer="system"
      features={[
        { id: 'f1', level: 1, name: 'Rage', description: '', grantGroups: [] },
        { id: 'f2', level: 1, name: 'Unarmored Defense', description: '', grantGroups: [] },
      ]}
    />
  ),
}
