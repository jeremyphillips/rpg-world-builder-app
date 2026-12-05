import type { Meta, StoryObj } from '@storybook/react-vite'
import { ArrayFieldContext, type ArrayFieldContextValue } from '@rpg/ui/form'
import { FormProvider, useForm } from 'react-hook-form'

import type { MonsterFormValues } from '../../../../../lib/form/monster-form-values'
import { MonsterSpellFrequencySlot } from '../frequency.slot'

const meta = {
  title: 'Dashboard/Content/Monsters/MonsterSpellFrequencySlot',
  component: MonsterSpellFrequencySlot,
} satisfies Meta<typeof MonsterSpellFrequencySlot>

export default meta

type Story = StoryObj<typeof meta>

const arrayContext: ArrayFieldContextValue = {
  items: [{ spellId: 'fireball' }],
  rowIndex: 0,
  fullArrayName: 'actions.0.spells',
  watchedValues: {},
}

function Host({ limitedUse }: { limitedUse?: unknown }) {
  const form = useForm<MonsterFormValues>({
    defaultValues: {
      actions: [
        {
          id: 'cast',
          kind: 'spell',
          name: 'Spellcasting',
          spells: [{ spellId: 'fireball', limitedUse }],
        },
      ],
    } as MonsterFormValues,
  })
  return (
    <FormProvider {...form}>
      <ArrayFieldContext.Provider value={arrayContext}>
        <MonsterSpellFrequencySlot />
      </ArrayFieldContext.Provider>
    </FormProvider>
  )
}

export const AtWill: Story = {
  render: () => <Host />,
}

export const PerEntryPool: Story = {
  render: () => (
    <Host
      limitedUse={{
        kind: 'uses',
        count: { kind: 'fixed', value: 2 },
        recovery: { minimumRest: 'long' },
      }}
    />
  ),
}
