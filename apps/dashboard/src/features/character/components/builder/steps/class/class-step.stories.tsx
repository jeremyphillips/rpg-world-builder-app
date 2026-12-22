import type { Meta, StoryObj } from '@storybook/react-vite'

import { createEmptyCharacterBuilderDraft, resolveCharacterBuild } from '@rpg/contracts'

import { createStandaloneBuilderContextFixture } from '../../../../lib/fixtures/character-builder-fixtures'
import { pickClass, pickSubclassesForClass } from '@/test/fixtures/pick'
import { populatedBuilderCatalog } from '@/test/fixtures/factories/additional/character-build-catalog'

import { ClassStep } from './class-step'

const fighter = pickClass('fighter')

function buildStory(draft = createEmptyCharacterBuilderDraft()) {
  const context = createStandaloneBuilderContextFixture({
    catalog: {
      ...populatedBuilderCatalog,
      classes: [fighter],
      subclasses: pickSubclassesForClass('fighter'),
    },
  })
  const resolution = resolveCharacterBuild(draft, context)
  if (resolution.catalog === 'unavailable') {
    throw new Error('catalog unavailable in ClassStep story')
  }
  return resolution
}

const meta = {
  title: 'Features/Character/Builder/ClassStep',
  component: ClassStep,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof ClassStep>

export default meta
type Story = StoryObj<typeof ClassStep>

export const ChooseClass: Story = {
  render: () => (
    <ClassStep
      resolution={buildStory()}
      validationIssues={[]}
      applyGraphChange={() => ({ kind: 'unchanged' })}
      graphChangeProposalOpen={false}
      onStepComplete={() => undefined}
    />
  ),
}

export const CommittedWithSubclassOption: Story = {
  render: () => (
    <ClassStep
      resolution={buildStory({
        ...createEmptyCharacterBuilderDraft(),
        class: { classId: fighter.id, level: 3 },
      })}
      validationIssues={[]}
      applyGraphChange={() => ({ kind: 'unchanged' })}
      graphChangeProposalOpen={false}
      onStepComplete={() => undefined}
    />
  ),
}
