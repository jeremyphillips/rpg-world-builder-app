import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { getSlotProgressionKindLabel } from '@rpg/contracts'
import { CatalogCard, buildClassCardViewModel, pickClass } from '@/features/content'
import { OptionCardImage } from '../option-card-image'

const meta = { title: 'Dashboard/Character/Stacked Catalog Card' } satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

function actions(name: string, disabled = false) {
  return {
    detailsAction: { label: 'Details', ariaLabel: `Details for ${name}`, onClick: fn() },
    selectAction: { label: 'Select', ariaLabel: `Select ${name}`, onClick: fn(), disabled },
  }
}

function artwork(path: string) {
  return (
    <OptionCardImage
      display={{
        src: `/assets/system/srd-cc-5.2.1/${path}.jpeg`,
        role: 'primary',
        sourceKind: 'system',
      }}
    />
  )
}

const fighter = buildClassCardViewModel(pickClass('fighter'))
const wizard = buildClassCardViewModel(pickClass('wizard'))

export const Browse: Story = {
  render: () => (
    <div className="grid max-w-5xl gap-4 md:grid-cols-3">
      <CatalogCard
        layout="stacked"
        entity={{ heading: fighter.label, description: fighter.description }}
        leadMedia={artwork('classes/primary/fighter')}
        {...actions(fighter.label)}
      />
      <CatalogCard
        layout="stacked"
        entity={{
          heading: wizard.label,
          description: wizard.description,
          status: [{ kind: 'badge', label: getSlotProgressionKindLabel('full-caster') }],
        }}
        leadMedia={artwork('classes/primary/wizard')}
        {...actions(wizard.label)}
      />
      <CatalogCard
        layout="stacked"
        entity={{ heading: 'Elf', supportingMetadata: ['Medium', 'Speed 30 ft.'] }}
        leadMedia={artwork('species/primary/elf')}
        detailsAction={actions('Elf').detailsAction}
        currentStatus={{ kind: 'badge', label: 'Selected', leadingIcon: 'check' }}
      />
      <CatalogCard
        layout="stacked"
        entity={{ heading: 'Champion', description: 'Excel in physical combat.' }}
        {...actions('Champion')}
      />
      <CatalogCard
        layout="stacked"
        entity={{
          heading: 'High Elf',
          description:
            'You know the Prestidigitation cantrip. Whenever you finish a Long Rest, you can replace it with a different Wizard cantrip.',
        }}
        {...actions('High Elf')}
      />
      <CatalogCard
        layout="stacked"
        entity={{
          heading: 'Knight of the Order of the Silver Crescent and the Evening Star',
          description: 'Requires level 3.',
        }}
        {...actions('Knight of the Order of the Silver Crescent and the Evening Star', true)}
      />
    </div>
  ),
}

export const NarrowWithoutArtwork: Story = {
  render: () => (
    <div className="max-w-xs">
      <CatalogCard
        layout="stacked"
        entity={{ heading: 'Dwarf', supportingMetadata: ['Medium', 'Speed 30 ft.'] }}
        {...actions('Dwarf')}
      />
    </div>
  ),
}
