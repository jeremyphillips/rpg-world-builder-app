import type { Meta, StoryObj } from '@storybook/react-vite'

import { withDashboardProviders } from '../../../../../../../.storybook/decorators'

import {
  createCharacterBuilderHostProps,
  createPopulatedStandaloneBuilderContextFixture,
} from '../../../../lib/fixtures/character-builder-fixtures'
import { CharacterBuilderShell } from '../character-builder-shell'

const meta = {
  title: 'Character Builder/CharacterBuilderShell',
  component: CharacterBuilderShell,
  parameters: { layout: 'fullscreen' },
  decorators: [withDashboardProviders],
} satisfies Meta<typeof CharacterBuilderShell>

export default meta
type Story = StoryObj<typeof CharacterBuilderShell>

export const Default: Story = {
  render: () => {
    const context = createPopulatedStandaloneBuilderContextFixture()

    return (
      <div className="mx-auto max-w-screen-2xl px-6 py-8">
        <CharacterBuilderShell
          {...createCharacterBuilderHostProps(context, {
            onExit: () => {},
            onSubmitted: () => {},
          })}
        />
      </div>
    )
  },
}
