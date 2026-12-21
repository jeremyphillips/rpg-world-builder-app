import type { Meta, StoryObj } from '@storybook/react-vite'

import {
  MODIFICATION_INDICATOR_EMPHASIS,
  MODIFICATION_INDICATOR_TONE,
  ModificationIndicator,
} from '../modification-indicator.client'

const meta = {
  title: 'Components/ModificationIndicator',
  component: ModificationIndicator,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `Campaign modification affordance. **Tone:** \`${MODIFICATION_INDICATOR_TONE}\` with emphasis \`${MODIFICATION_INDICATOR_EMPHASIS}\` (canonical in every consumer). Icon is decorative; label carries meaning.`,
      },
    },
  },
} satisfies Meta<typeof ModificationIndicator>

export default meta
type Story = StoryObj<typeof meta>

export const Uncounted: Story = {}

export const Counted: Story = {
  args: {
    count: 2,
  },
}

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <ModificationIndicator count={4} size="sm" />
      <ModificationIndicator count={4} size="md" />
    </div>
  ),
}

export const HiddenAtZero: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <ModificationIndicator count={0} />
      <span>Only this line is visible when count is zero.</span>
    </div>
  ),
}
