import type { Meta, StoryObj } from '@storybook/react-vite'

import { Button } from '../../button/button.client'
import { Text } from '../../typography/text'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../collapsible.client'

const meta = {
  title: 'Components/Collapsible',
  parameters: { layout: 'padded' },
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  render: () => (
    <Collapsible defaultOpen className="max-w-md">
      <CollapsibleTrigger asChild>
        <Button variant="outline">Heritage details</Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <Text variant="muted">Optional ancestry notes stay hidden until the trigger opens.</Text>
      </CollapsibleContent>
    </Collapsible>
  ),
}
