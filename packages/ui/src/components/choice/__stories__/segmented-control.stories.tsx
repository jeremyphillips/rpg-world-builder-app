import { Icon } from '../../ui/icon/icon'
import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  getContentTypeTerm,
  getSpellCollectionKindLabel,
  vocabularyTermLabel,
} from '@rpg/contracts'
import { useState } from 'react'

import { SegmentedControl } from '../segmented-control.client'

const meta = {
  title: 'Components/SegmentedControl',
  component: SegmentedControl,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof SegmentedControl>

export default meta
type Story = StoryObj<typeof meta>

export const AutoWidthSegments: Story = {
  args: {
    'aria-label': 'Search filter group',
    value: 'all',
    segmentWidth: 'auto',
    options: [
      { value: 'all', label: 'All' },
      { value: 'characters', label: 'Characters' },
      { value: 'content', label: 'Content' },
      { value: 'game-terms', label: 'Game Terms' },
    ],
    onValueChange: () => undefined,
  },
  render: (args) => {
    const [value, setValue] = useState(args.value)
    return <SegmentedControl {...args} value={value} onValueChange={(next) => setValue(next)} />
  },
}

export const SearchFilterCounts: Story = {
  args: {
    'aria-label': 'Filter results by type',
    value: 'content',
    segmentWidth: 'auto',
    options: [
      { value: 'all', label: 'All', metadata: '24' },
      { value: 'characters', label: 'Characters', metadata: '3' },
      { value: 'content', label: 'Content', metadata: '14' },
      { value: 'game-terms', label: 'Game Terms', metadata: '7' },
    ],
    onValueChange: () => undefined,
  },
  render: (args) => {
    const [value, setValue] = useState(args.value)
    return <SegmentedControl {...args} value={value} onValueChange={(next) => setValue(next)} />
  },
}

export const LeadingIcons: Story = {
  args: {
    'aria-label': 'Form sections',
    value: 'basics',
    fullWidth: true,
    options: [
      { value: 'basics', label: 'Basics', leadingIcon: <Icon name="book-open" size="2xl" /> },
      {
        value: 'proficiencies',
        label: 'Proficiencies',
        leadingIcon: <Icon name="list-checks" size="2xl" />,
      },
      {
        value: 'spellcasting',
        label: 'Spellcasting',
        leadingIcon: <Icon name="sparkles" size="2xl" />,
      },
      { value: 'features', label: 'Features', leadingIcon: <Icon name="flag" size="2xl" /> },
    ],
    onValueChange: () => undefined,
  },
  render: (args) => {
    const [value, setValue] = useState(args.value)
    return <SegmentedControl {...args} value={value} onValueChange={(next) => setValue(next)} />
  },
}

export const CompactSize: Story = {
  args: {
    'aria-label': 'Presentation',
    value: 'primary',
    segmentWidth: 'auto',
    size: 'sm',
    options: [
      { value: 'primary', label: 'Primary' },
      { value: 'banner', label: 'Banner' },
      { value: 'portrait', label: 'Portrait' },
    ],
    onValueChange: () => undefined,
  },
  render: (args) => {
    const [value, setValue] = useState(args.value)
    return <SegmentedControl {...args} value={value} onValueChange={(next) => setValue(next)} />
  },
}

export const TwoSegments: Story = {
  args: {
    'aria-label': 'Spell picker mode',
    value: 'cantrips',
    fullWidth: true,
    options: [
      {
        value: 'cantrips',
        label: getSpellCollectionKindLabel('cantrips'),
        metadata: '1/3',
      },
      {
        value: 'spells',
        label: vocabularyTermLabel(getContentTypeTerm('spells'), {
          number: 'plural',
          casing: 'title',
        }),
        metadata: '3/4',
      },
    ],
    onValueChange: () => undefined,
  },
  render: (args) => {
    const [value, setValue] = useState<'cantrips' | 'spells'>('cantrips')
    return (
      <SegmentedControl
        {...args}
        value={value}
        onValueChange={(next) => setValue(next as 'cantrips' | 'spells')}
      />
    )
  },
}
