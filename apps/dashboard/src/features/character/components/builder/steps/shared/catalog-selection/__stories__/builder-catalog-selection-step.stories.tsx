import type { Meta, StoryObj } from '@storybook/react-vite'

import { createEmptyCharacterBuilderDraft, resolveCharacterBuild } from '@rpg/contracts'

import { pickClass, pickSubclassesForClass } from '@/test/fixtures/pick'
import { populatedBuilderCatalog } from '@/test/fixtures/factories/additional/character-build-catalog'
import { createStandaloneBuilderContextFixture } from '../../../../../../lib/fixtures/character-builder-fixtures'

import { BuilderCatalogSelectionStep } from '../builder-catalog-selection-step'
import { useClassCatalogSelectionConfig } from '../../../class/use-class-catalog-selection-config'

const fighter = pickClass('fighter')

function ClassCatalogHarness({
  draft = createEmptyCharacterBuilderDraft(),
}: {
  draft?: ReturnType<typeof createEmptyCharacterBuilderDraft>
}) {
  const context = createStandaloneBuilderContextFixture({
    catalog: {
      ...populatedBuilderCatalog,
      classes: [fighter],
      subclasses: pickSubclassesForClass('fighter'),
    },
  })
  const resolution = resolveCharacterBuild(draft, context)
  if (resolution.catalog === 'unavailable') {
    throw new Error('catalog unavailable')
  }
  const config = useClassCatalogSelectionConfig({
    resolution,
    applyGraphChange: () => ({ kind: 'unchanged' }),
  })
  return (
    <BuilderCatalogSelectionStep
      resolution={resolution}
      validationIssues={[]}
      applyGraphChange={() => ({ kind: 'unchanged' })}
      graphChangeProposalOpen={false}
      config={config}
    />
  )
}

const meta = {
  title: 'Features/Character/Builder/BuilderCatalogSelectionStep',
  component: BuilderCatalogSelectionStep,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof BuilderCatalogSelectionStep>

export default meta
type Story = StoryObj<typeof BuilderCatalogSelectionStep>

export const BrowseClass: Story = {
  render: () => <ClassCatalogHarness />,
}

export const CommittedClass: Story = {
  render: () => (
    <ClassCatalogHarness
      draft={{
        ...createEmptyCharacterBuilderDraft(),
        class: { classId: fighter.id, level: 1 },
      }}
    />
  ),
}
