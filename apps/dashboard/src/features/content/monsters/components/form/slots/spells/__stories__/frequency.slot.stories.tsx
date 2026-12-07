import type { Meta, StoryObj } from '@storybook/react-vite'
import { FormItems } from '@rpg/ui/form'
import { FormProvider, useForm } from 'react-hook-form'

import { monsterSpellFrequencyGroupItems } from '../../../../../lib/actions/spell/monster-spell-frequency-fields'
import type { MonsterFormValues } from '../../../../../lib/form/monster-form-values'

const meta = {
  title: 'Dashboard/Content/Monsters/MonsterSpellFrequencySlot',
  parameters: { layout: 'padded' },
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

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
      <FormItems
        idPrefix="spell-frequency-slot-story"
        namePrefix="actions.0.spells.0"
        items={[
          {
            kind: 'slot',
            composition: 'group',
            name: 'frequency',
            boundNames: ['limitedUse'],
            items: monsterSpellFrequencyGroupItems(),
          },
        ]}
      />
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
