import type { Meta, StoryObj } from '@storybook/react-vite'

import { ClassSubclassExploreSupplement } from '../class-subclass-explore-supplement'

const meta = {
  title: 'Features/Character/Builder/ClassSubclassExploreSupplement',
  component: ClassSubclassExploreSupplement,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof ClassSubclassExploreSupplement>

export default meta
type Story = StoryObj<typeof ClassSubclassExploreSupplement>

export const BelowUnlock: Story = {
  args: {
    unlockLevel: 3,
    onExplore: () => undefined,
  },
}
