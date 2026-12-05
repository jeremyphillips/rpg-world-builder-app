import type { Meta, StoryObj } from '@storybook/react-vite'

import { EntityCard } from '@/features/content'
import { Text } from '@rpg/ui'

import { SelectionRemoveAction } from '../selection-remove-action'

const meta = {
  title: 'Character Builder/SelectionRemoveAction',
  component: SelectionRemoveAction,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof SelectionRemoveAction>

export default meta
type Story = StoryObj<typeof SelectionRemoveAction>

export const Standalone: Story = {
  args: {
    itemLabel: 'Stealth',
    onRemove: () => undefined,
  },
}

export const WithEntityCardTrailing: Story = {
  render: () => (
    <EntityCard
      entity={{
        heading: 'Stealth',
        status: [{ kind: 'badge', label: 'Stale', appearance: 'soft', tone: 'neutral' }],
      }}
      trailing={{
        kind: 'utility',
        content: <SelectionRemoveAction itemLabel="Stealth" onRemove={() => undefined} />,
      }}
      density="compact"
    />
  ),
}

export const GrantedEntityCardContext: Story = {
  render: () => (
    <EntityCard
      entity={{
        heading: 'DEX · Dexterity',
        description: (
          <Text as="span" variant="muted">
            Granted by Rogue
          </Text>
        ),
      }}
      density="compact"
    />
  ),
}
