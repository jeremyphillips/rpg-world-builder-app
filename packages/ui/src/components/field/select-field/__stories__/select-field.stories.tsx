import type { Meta, StoryObj } from '@storybook/react-vite'

import { SelectField } from '../select-field'

const options = [
  { label: 'Lawful Good', value: 'lg' },
  { label: 'Neutral', value: 'n' },
  { label: 'Chaotic Evil', value: 'ce' },
]

const trailingOptions = [
  {
    kind: 'group' as const,
    label: "Use another action's ability",
    options: [
      {
        label: 'Spellcasting (Intelligence)',
        value: 'shared:spellcasting',
        trailing: { text: 'DC 15', variant: 'strong' as const },
      },
    ],
  },
  {
    kind: 'group' as const,
    label: 'Choose an ability',
    options: [
      {
        label: 'Intelligence',
        value: 'int',
        trailing: { text: 'DC 15', variant: 'strong' as const },
      },
      {
        label: 'Wisdom',
        value: 'wis',
        trailing: { text: 'DC 13', variant: 'strong' as const },
      },
      {
        label: 'Charisma',
        value: 'cha',
        trailing: { text: '4 spells', variant: 'quiet' as const },
      },
    ],
  },
]

const meta = {
  title: 'Forms/SelectField',
  component: SelectField,
  args: {
    id: 'alignment',
    label: 'Alignment',
    placeholder: 'Choose an alignment',
    options,
  },
} satisfies Meta<typeof SelectField>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const WithHint: Story = {
  args: { hint: 'You can change this later.' },
}

export const WithError: Story = {
  args: { error: 'Pick an alignment to continue.' },
}

export const Disabled: Story = { args: { disabled: true, defaultValue: 'n' } }

/** Trigger uses digit tokens; container stays full width so label and hint are not compressed. */
export const WithDigits: Story = {
  args: {
    id: 'spellcasting-level',
    label: 'Spellcasting level',
    hint: 'First class level at which this class gains spellcasting',
    digits: 2,
    defaultValue: '1',
    options: [
      { label: '1', value: '1' },
      { label: '2', value: '2' },
    ],
  },
}

export const InlineWithChrome: Story = {
  args: {
    labelPosition: 'inline',
    hint: 'Inline label and hint sit inside the container.',
    chrome: { variant: 'container' },
    defaultValue: 'n',
  },
}

export const DisabledOptionReason: Story = {
  args: {
    id: 'movement-mode',
    label: 'Mode',
    defaultValue: 'walk',
    options: [
      { label: 'Walk', value: 'walk' },
      { label: 'Fly', value: 'fly', disabled: true, disabledReason: 'Already used' },
    ],
  },
}

/**
 * `FieldOption.trailing` with `strong` (DC) and `quiet` (counts) in grouped options.
 * Open the list to verify metadata aligns to the right edge in each row and on the trigger.
 */
export const WithOptionTrailing: Story = {
  args: {
    id: 'spellcasting-ability',
    label: 'Spellcasting ability',
    hint: 'Strong trailing for resolved DCs; quiet for supporting counts.',
    value: 'int',
    options: trailingOptions,
  },
  render: (args) => (
    <div className="w-full max-w-md">
      <SelectField {...args} />
    </div>
  ),
}
