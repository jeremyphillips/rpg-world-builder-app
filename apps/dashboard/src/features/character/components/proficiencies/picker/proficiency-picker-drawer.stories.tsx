import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { Button } from '@rpg/ui'

import { ProficiencyPickerDrawer } from './proficiency-picker-drawer'
import {
  proficiencyPickerAcrobaticsOptionId,
  proficiencyPickerCatalogIndexFixture,
  proficiencyPickerItemsFixture,
  proficiencyPickerLanguageCatalogIndexFixture,
  proficiencyPickerLanguageChoiceSetFixture,
  proficiencyPickerLanguageItemsFixture,
  proficiencyPickerOpenItemsFixture,
  proficiencyPickerSkillChoiceSetFixture,
  proficiencyPickerStealthOptionId,
} from './proficiency-picker-drawer.fixtures'

const meta = {
  title: 'Character Builder/ProficiencyPickerDrawer',
  component: ProficiencyPickerDrawer,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ProficiencyPickerDrawer>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    open: true,
    onOpenChange: () => undefined,
    choiceSet: proficiencyPickerSkillChoiceSetFixture,
    selectedIds: [],
    items: proficiencyPickerOpenItemsFixture,
    catalogIndex: proficiencyPickerCatalogIndexFixture,
    onSelectOption: () => undefined,
    onRemoveOption: () => undefined,
  },
  render: function Render(args) {
    const [open, setOpen] = useState(args.open)

    return (
      <>
        <Button variant="primary" className="m-8" onClick={() => setOpen(true)}>
          Open proficiency picker
        </Button>
        <ProficiencyPickerDrawer {...args} open={open} onOpenChange={setOpen} />
      </>
    )
  },
}

export const SelectionFull: Story = {
  args: {
    open: true,
    onOpenChange: () => undefined,
    choiceSet: proficiencyPickerSkillChoiceSetFixture,
    selectedIds: [proficiencyPickerStealthOptionId, proficiencyPickerAcrobaticsOptionId],
    items: proficiencyPickerItemsFixture,
    catalogIndex: proficiencyPickerCatalogIndexFixture,
    onSelectOption: () => undefined,
    onRemoveOption: () => undefined,
  },
}

export const NoOptions: Story = {
  args: {
    open: true,
    onOpenChange: () => undefined,
    choiceSet: proficiencyPickerSkillChoiceSetFixture,
    selectedIds: [],
    items: [],
    catalogIndex: proficiencyPickerCatalogIndexFixture,
    onSelectOption: () => undefined,
    onRemoveOption: () => undefined,
  },
}

export const OriginLanguages: Story = {
  args: {
    open: true,
    onOpenChange: () => undefined,
    choiceSet: proficiencyPickerLanguageChoiceSetFixture,
    selectedIds: [],
    items: proficiencyPickerLanguageItemsFixture,
    catalogIndex: proficiencyPickerLanguageCatalogIndexFixture,
    onSelectOption: () => undefined,
    onRemoveOption: () => undefined,
  },
}
