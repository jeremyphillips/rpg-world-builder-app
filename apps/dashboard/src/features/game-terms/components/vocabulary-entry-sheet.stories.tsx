import type { Meta, StoryObj } from '@storybook/react-vite'

import { CREATURE_TYPE_CREATE_HEADLINE } from '@/features/vocabulary/lib/creature-type-vocabulary-entry-form.lib'

import { VocabularyEntrySheet } from './vocabulary-entry-sheet'

const editEntry = {
  id: 'fey-kin',
  label: 'Fey Kin',
  description: 'Otherworldly ancestry.',
  source: 'campaign' as const,
  status: 'active' as const,
  usedBy: 2,
}

const meta = {
  title: 'Game Terms/VocabularyEntrySheet',
  component: VocabularyEntrySheet,
  parameters: { layout: 'fullscreen' },
  args: {
    open: true,
    onOpenChange: () => undefined,
    campaignId: 'camp_1',
    setId: 'creature-types' as const,
    createHeadline: CREATURE_TYPE_CREATE_HEADLINE,
    isPending: false,
    onResult: async () => undefined,
  },
} satisfies Meta<typeof VocabularyEntrySheet>

export default meta
type Story = StoryObj<typeof meta>

/** G5 canonical: fresh create form in ContentFormDrawer. */
export const CreateOpen: Story = {
  args: {
    mode: 'create',
    onResult: async () => undefined,
  },
}

/** G5 canonical: edit session with entry defaults. */
export const EditOpen: Story = {
  args: {
    mode: 'edit',
    entry: editEntry,
    onResult: async () => undefined,
  },
}

/** G5 canonical: pending submit disables dismissal controls. */
export const Pending: Story = {
  args: {
    mode: 'create',
    isPending: true,
    onResult: async () => undefined,
  },
}
