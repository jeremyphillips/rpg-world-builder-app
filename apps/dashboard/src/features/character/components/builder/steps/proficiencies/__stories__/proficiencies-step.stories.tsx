import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import { createEmptyCharacterBuilderDraft, resolveCharacterBuild } from '@rpg/contracts'

import {
  createProficienciesStepOriginLanguagesFixture,
  createProficienciesStepRogueFixture,
  createProficienciesStepRogueWithSkillSelectionsFixture,
  createProficienciesStepRogueWithStaleSkillFixture,
} from '../../../../../lib/proficiencies/proficiencies-step.fixtures'
import { createStandaloneBuilderContextFixture } from '../../../../../lib/fixtures/character-builder-fixtures'
import { ProficienciesStep } from '../proficiencies-step'

const emptyContext = createStandaloneBuilderContextFixture()

const meta = {
  title: 'Character Builder/ProficienciesStep',
  component: ProficienciesStep,
  parameters: { layout: 'padded' },
  args: {
    onNavigateToStep: fn(),
  },
} satisfies Meta<typeof ProficienciesStep>

export default meta
type Story = StoryObj<typeof ProficienciesStep>

export const Empty: Story = {
  render: () => (
    <ProficienciesStep
      resolution={resolveCharacterBuild(createEmptyCharacterBuilderDraft(), emptyContext)}
      validationIssues={[]}
      applyChoiceSelection={() => undefined}
      onNavigateToStep={fn()}
    />
  ),
}

export const OriginLanguages: Story = {
  render: () => {
    const { resolution } = createProficienciesStepOriginLanguagesFixture()

    return (
      <ProficienciesStep
        resolution={resolution}
        validationIssues={[]}
        applyChoiceSelection={() => undefined}
        onNavigateToStep={fn()}
      />
    )
  },
}

export const Rogue: Story = {
  render: () => {
    const { resolution } = createProficienciesStepRogueFixture()

    return (
      <ProficienciesStep
        resolution={resolution}
        validationIssues={[]}
        applyChoiceSelection={() => undefined}
        onNavigateToStep={fn()}
      />
    )
  },
}

export const RogueWithSelections: Story = {
  render: () => {
    const { resolution } = createProficienciesStepRogueWithSkillSelectionsFixture()

    return (
      <ProficienciesStep
        resolution={resolution}
        validationIssues={[]}
        applyChoiceSelection={() => undefined}
        onNavigateToStep={fn()}
      />
    )
  },
}

export const RogueStaleSelection: Story = {
  render: () => {
    const { resolution } = createProficienciesStepRogueWithStaleSkillFixture()

    return (
      <ProficienciesStep
        resolution={resolution}
        validationIssues={[]}
        applyChoiceSelection={() => undefined}
        onNavigateToStep={fn()}
      />
    )
  },
}
