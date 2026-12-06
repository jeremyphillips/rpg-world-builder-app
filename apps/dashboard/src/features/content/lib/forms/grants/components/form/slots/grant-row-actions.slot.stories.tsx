import type { Meta, StoryObj } from '@storybook/react-vite'
import { TabbedForm } from '@rpg/ui/form'
import { z } from 'zod'

import { persistedGrantGroupField } from '../../../persisted-grant-fields'
import { persistedGrantGroupsFormSchema } from '../../../persisted-grant-form-schema'
import { GrantRowActionsSlot } from './grant-row-actions.slot'

const meta = {
  component: GrantRowActionsSlot,
  title: 'Content/Grants/Grant row actions',
} satisfies Meta<typeof GrantRowActionsSlot>
export default meta

export const IncompleteGrantRow: StoryObj<typeof meta> = {
  render: () => (
    <TabbedForm
      schema={z.object({ grantGroups: persistedGrantGroupsFormSchema })}
      tabs={[{ id: 'grants', label: 'Grants', fields: [persistedGrantGroupField({})] }]}
      defaultValues={{
        grantGroups: [{ grants: [{ kind: 'sense', id: 'draft-sense', type: 'darkvision' }] }],
      }}
      onSubmit={async () => undefined}
    />
  ),
}

export const GroupedGrants: StoryObj<typeof meta> = {
  render: () => (
    <TabbedForm
      schema={z.object({ grantGroups: persistedGrantGroupsFormSchema })}
      tabs={[{ id: 'grants', label: 'Grants', fields: [persistedGrantGroupField({})] }]}
      defaultValues={{
        grantGroups: [
          { grants: [{ kind: 'languages', id: 'common', languageIds: ['common'] }] },
          {
            unlock: { level: 3 },
            grants: [{ kind: 'languages', id: 'elvish', languageIds: ['elvish'] }],
          },
        ],
      }}
      onSubmit={async () => undefined}
    />
  ),
}
