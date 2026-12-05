import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import { createEmptyCharacterBuilderDraft, resolveCharacterBuild } from '@rpg/contracts'

import { createStandaloneBuilderContextFixture } from '../../../../lib/fixtures/character-builder-fixtures'
import { getBuilderChromeCopy } from '../../../../lib/builder/builder-chrome-copy'
import { ReviewStep } from './review-step'

const context = createStandaloneBuilderContextFixture()
const pcChrome = getBuilderChromeCopy('standalone_pc')
const emptyDraft = createEmptyCharacterBuilderDraft()
const blockingDraft = {
  ...emptyDraft,
  class: { classId: 'srd-cc-5.2.1:fighter', level: 1 as const },
}

const meta = {
  title: 'Character Builder/ReviewStep',
  component: ReviewStep,
  args: {
    context,
    draft: emptyDraft,
    preview: null,
    resolution: resolveCharacterBuild(emptyDraft, context),
    validationIssues: [],
    validationHeading: pcChrome.reviewValidationHeading,
    onNavigateToStep: fn(),
  },
} satisfies Meta<typeof ReviewStep>

export default meta
type Story = StoryObj<typeof ReviewStep>

export const Incomplete: Story = {
  args: {
    draft: blockingDraft,
    resolution: resolveCharacterBuild(blockingDraft, context),
    validationIssues: [
      {
        code: 'name_required',
        message: 'Enter a character name.',
        path: 'identity.name',
        stepId: 'identity',
      },
    ],
  },
}
