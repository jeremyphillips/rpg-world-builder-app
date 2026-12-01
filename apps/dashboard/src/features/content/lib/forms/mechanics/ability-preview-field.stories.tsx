import type { Meta, StoryObj } from '@storybook/react'
import { FormProvider, useForm } from 'react-hook-form'

import { AbilitySourcePreviewAbilityField } from './ability-preview-field'

type StoryValues = {
  scores: Record<string, number>
  proficiencyBonus: number
  source: { ability?: string; proficient: boolean }
}

function StoryHost() {
  const form = useForm<StoryValues>({
    defaultValues: {
      scores: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 10 },
      proficiencyBonus: 3,
      source: { proficient: true },
    },
  })
  return (
    <FormProvider {...form}>
      <AbilitySourcePreviewAbilityField
        name="source.ability"
        proficientName="source.proficient"
        role="save-dc"
        context={{
          kind: 'direct',
          abilityScoresPath: 'scores',
          proficiencyBonusPath: 'proficiencyBonus',
        }}
        label="DC ability"
      />
    </FormProvider>
  )
}

const meta = {
  title: 'Content/Forms/Ability preview field',
  component: AbilitySourcePreviewAbilityField,
  render: () => <StoryHost />,
} satisfies Meta<typeof AbilitySourcePreviewAbilityField>

export default meta

type Story = StoryObj<typeof meta>

export const DirectSaveDcContext: Story = {}
