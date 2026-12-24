import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import {
  createEmptyCharacterBuilderDraft,
  resolveCharacterBuild,
  type CharacterBuildValidationIssue,
} from '@rpg/contracts'

import {
  createFeatsStepConfiguredMagicInitiateFixture,
  createFeatsStepContextFixture,
  createFeatsStepEmptyFixture,
  createFeatsStepFullHumanFighterFixture,
  createFeatsStepPaladinExclusiveBranchFixture,
  createFeatsStepPartialHumanFighterFixture,
  createFeatsStepRepeatedAsiFixture,
  createFeatsStepWizardAsiFixture,
  featsStepValidationIssues,
} from '../../../../lib/feats/feats-step.fixtures'
import { FeatsStep } from './feats-step'

const noopGraphChange = () => ({ kind: 'unchanged' as const })

function renderFeatsStep(
  resolution: ReturnType<typeof createFeatsStepPartialHumanFighterFixture>['resolution'],
  validationIssues: readonly CharacterBuildValidationIssue[] = [],
) {
  if (resolution.catalog === 'unavailable') {
    return <div>Catalog unavailable</div>
  }
  return (
    <FeatsStep
      resolution={resolution}
      validationIssues={validationIssues}
      applyGraphChange={noopGraphChange}
      onNavigateToStep={fn()}
      onStepComplete={fn()}
    />
  )
}

const meta = {
  title: 'Dashboard/Character/Builder/FeatsStep',
  component: FeatsStep,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof FeatsStep>

export default meta

type Story = StoryObj<typeof FeatsStep>

export const Empty: Story = {
  render: () => renderFeatsStep(createFeatsStepEmptyFixture().resolution),
}

export const PartialHumanFighter: Story = {
  render: () => renderFeatsStep(createFeatsStepPartialHumanFighterFixture().resolution),
}

export const FullHumanFighter: Story = {
  render: () => renderFeatsStep(createFeatsStepFullHumanFighterFixture().resolution),
}

export const WizardLevelFourAsi: Story = {
  name: 'Unavailable feat pool (Wizard ASI)',
  render: () => renderFeatsStep(createFeatsStepWizardAsiFixture().resolution),
}

export const RepeatedAsiLevelSix: Story = {
  name: 'Repeated ASI occurrences',
  render: () => renderFeatsStep(createFeatsStepRepeatedAsiFixture().resolution),
}

export const ConfiguredMagicInitiate: Story = {
  render: () => renderFeatsStep(createFeatsStepConfiguredMagicInitiateFixture().resolution),
}

export const PaladinExclusiveBranches: Story = {
  render: () => renderFeatsStep(createFeatsStepPaladinExclusiveBranchFixture().resolution),
}

export const WithValidationErrors: Story = {
  render: () =>
    renderFeatsStep(
      createFeatsStepPartialHumanFighterFixture().resolution,
      featsStepValidationIssues,
    ),
}

export const HumanOriginOnlyBeforeClass: Story = {
  render: () => {
    const context = createFeatsStepContextFixture()
    const human = context.catalog.species.find((row) => row.slug === 'human')
    const resolution = resolveCharacterBuild(
      {
        ...createEmptyCharacterBuilderDraft(),
        species: { speciesId: human?.id },
        class: { level: 1 },
      },
      context,
    )
    return renderFeatsStep(resolution)
  },
}
