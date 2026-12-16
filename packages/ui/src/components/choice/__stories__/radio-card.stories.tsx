import { Icon } from '../../icon/icon'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { action } from 'storybook/actions'
import { ClassReferenceTable } from '../../../stories/semantic-classes/class-reference-table'
import { Button } from '../../button/button.client'
import { RADIO_CARD_CLASS_SPECS } from '../radio-card.styles'
import { NumberStepper } from '../../field/primitives/number-stepper/number-stepper.client'
import { RadioCard } from '../radio-card.client'
import {
  SelectionOptionCardEmbeddedPanel,
  SelectionOptionCardEmbeddedPanelHeader,
  SelectionOptionCardEmbeddedPanelList,
  SelectionOptionCardEmbeddedPanelRow,
} from '../../selection-option-card/selection-option-card-embedded-panel.client'

const options = [
  {
    label: 'Modern 5e',
    value: '5e',
    badge: 'Recommended',
    description:
      'A familiar modern fantasy rules framework with ascending armor class, proficiency-based advancement, ability checks, saving throws, and standardized d20 combat.',
    summaryItems: ['Ascending AC', 'Proficiency bonus', 'Ability checks', 'Saving throws'],
  },
  {
    label: 'Modern 3e',
    value: '3e',
    description:
      'A detailed d20 framework with ascending armor class, attack bonuses, Fortitude/Reflex/Will saves, skill ranks, feats, and more granular character customization.',
    summaryItems: ['Ascending AC', 'Attack bonuses', 'Fort/Ref/Will', 'Skills & feats'],
  },
  {
    label: 'Classic Basic',
    value: 'becmi',
    description:
      'Fast old-school play with descending armor class, class tables, simple saves, and lightweight character options.',
    summaryItems: ['Descending AC', 'Class tables', 'Simple saves'],
  },
]

const meta = {
  title: 'Forms/Controls/RadioCard',
  component: RadioCard,
  args: {
    'aria-label': 'Edition preset',
    options,
  },
} satisfies Meta<typeof RadioCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const WithSelection: Story = { args: { defaultValue: '5e' } }

export const Disabled: Story = { args: { disabled: true, defaultValue: '5e' } }

export const SingleOption: Story = {
  args: {
    options: [
      {
        label: 'Modern 5e',
        value: '5e',
        badge: 'Recommended',
        description:
          'A familiar modern fantasy rules framework with ascending armor class, proficiency-based advancement, ability checks, saving throws, and standardized d20 combat.',
        summaryItems: ['Ascending AC', 'Proficiency bonus', 'Ability checks', 'Saving throws'],
      },
    ],
  },
}

const gridOptions = [
  {
    label: 'Modern 5e',
    value: '5e',
    badge: 'Recommended',
    description: 'Familiar modern fantasy with proficiency-based advancement and d20 combat.',
    summaryItems: ['Ascending AC', 'Proficiency bonus'],
  },
  {
    label: 'Modern 3e',
    value: '3e',
    description: 'Detailed d20 framework with skills, feats, and granular customization.',
    summaryItems: ['Fort/Ref/Will', 'Skills & feats'],
  },
  {
    label: 'Pathfinder 2e',
    value: 'pf2e',
    description: 'Tactical three-action combat with degrees of success and modular feats.',
    summaryItems: ['Three actions', 'Degrees of success'],
  },
  {
    label: 'Classic Basic',
    value: 'becmi',
    description: 'Fast old-school play with descending armor class and simple saves.',
    summaryItems: ['Descending AC', 'Class tables'],
  },
]

export const RadioOnRightTwoColumnGrid: Story = {
  args: {
    columns: 'two',
    options: gridOptions,
    defaultValue: '5e',
  },
}

const iconControlTableTypeOptions = [
  {
    label: 'Level progression',
    value: 'levelProgression',
    description: 'Values by character level',
    icon: <Icon name="chart-no-axes-column" size="2xl" />,
  },
  {
    label: 'General table',
    value: 'general',
    description: 'Custom rows and columns',
    icon: <Icon name="grid-3x3" size="2xl" />,
  },
]

export const IconControlTwoColumnGrid: Story = {
  args: {
    'aria-label': 'Table type',
    visualControl: 'icon',
    density: 'compact',
    columns: 'two',
    options: iconControlTableTypeOptions,
    defaultValue: 'levelProgression',
  },
}

const compactBuilderOptions = [
  {
    label: 'Dwarf',
    value: 'dwarf',
    description: 'Humanoid',
    summaryItems: ['Darkvision', 'Dwarven Resilience', 'Forge Wise'],
    onDetails: action('onDetails'),
  },
  {
    label: 'Dragonborn',
    value: 'dragonborn',
    description: 'Humanoid',
    onDetails: action('onDetails'),
  },
  {
    label: 'Fighter',
    value: 'fighter',
    description: 'Strength · d10 Hit Die',
  },
]

/** Builder species/class cards: compact density, inline summary, optional info details action. */
export const Compact: Story = {
  args: {
    'aria-label': 'Character builder option',
    density: 'compact',
    options: compactBuilderOptions,
    defaultValue: 'dwarf',
  },
}

/** Builder dependent-choice cards: stacked grant summaries. */
export const DependentChoice: Story = {
  args: {
    'aria-label': 'Elven Lineage',
    density: 'compact',
    defaultValue: 'drow',
    options: [
      {
        label: 'Drow',
        value: 'drow',
        summaryLines: [
          'L1: Darkvision 120 ft · Dancing Lights cantrip',
          'L3: Faerie Fire spell',
          'L5: Darkness spell',
        ],
      },
      {
        label: 'High Elf',
        value: 'high-elf',
        summaryLines: [
          'L1: Prestidigitation cantrip',
          'L3: Detect Magic spell',
          'L5: Misty Step spell',
        ],
      },
    ],
  },
}

/** Configuration-panel radio rows: lighter chrome than parent species cards. */
export const RowVariant: Story = {
  args: {
    'aria-label': 'Elven Lineage',
    variant: 'row',
    density: 'compact',
    defaultValue: 'drow',
    options: [
      {
        label: 'Drow',
        value: 'drow',
        summaryLines: [
          'L1: Darkvision 120 ft · Dancing Lights cantrip',
          'L3: Faerie Fire spell',
          'L5: Darkness spell',
        ],
      },
      {
        label: 'High Elf',
        value: 'high-elf',
        summaryLines: [
          'L1: Prestidigitation cantrip',
          'L3: Detect Magic spell',
          'L5: Misty Step spell',
        ],
      },
    ],
  },
}

/** Parent species card with inline titleMeta. */
export const ParentChoiceTitleMeta: Story = {
  args: {
    'aria-label': 'Species',
    density: 'compact',
    defaultValue: 'elf',
    options: [
      {
        label: 'Elf',
        value: 'elf',
        description: 'Humanoid',
        titleMeta: 'Heritage required',
        summaryItems: ['Darkvision', 'Fey Ancestry', 'Keen Senses', 'Trance'],
        onDetails: action('onDetails'),
      },
    ],
  },
}

/** Selected parent card revealing a dependent-choice region inside the shell. */
export const EmbeddedDependentChoice: Story = {
  args: {
    'aria-label': 'Species',
    density: 'compact',
    defaultValue: 'gnome',
    options: [
      {
        label: 'Gnome',
        value: 'gnome',
        description: 'Humanoid',
        titleMeta: 'Heritage required',
        summaryItems: ['Darkvision', 'Gnomish Cunning'],
        onDetails: action('onDetails'),
        embeddedSlotTone: 'panel',
        embeddedContent: (
          <SelectionOptionCardEmbeddedPanel>
            <SelectionOptionCardEmbeddedPanelHeader
              title="Gnomish Lineage"
              titleAs="h3"
              description="Choose one option."
              endSlot={
                <span className="shrink-0 text-right leading-snug text-style-caption">
                  Required
                </span>
              }
            />
            <SelectionOptionCardEmbeddedPanelList>
              <SelectionOptionCardEmbeddedPanelRow label="Forest Gnome">
                <Button type="button" variant="text" size="xs">
                  Select
                </Button>
              </SelectionOptionCardEmbeddedPanelRow>
              <SelectionOptionCardEmbeddedPanelRow label="Rock Gnome">
                <NumberStepper
                  size="xs"
                  min={0}
                  max={1}
                  value={1}
                  aria-label="Example"
                  onChange={() => undefined}
                />
              </SelectionOptionCardEmbeddedPanelRow>
            </SelectionOptionCardEmbeddedPanelList>
          </SelectionOptionCardEmbeddedPanel>
        ),
      },
      {
        label: 'Dwarf',
        value: 'dwarf',
        description: 'Humanoid',
        summaryItems: ['Darkvision', 'Dwarven Resilience'],
        onDetails: action('onDetails'),
      },
    ],
  },
}

export const ClassReference: Story = {
  tags: ['control-parity'],
  parameters: { semanticClasses: true },
  render: () => (
    <ClassReferenceTable
      rows={RADIO_CARD_CLASS_SPECS.map((spec) => ({
        key: spec.key,
        sample: (
          <div data-semantic-class-target className={spec.className}>
            Sample
          </div>
        ),
        propsLabel: spec.key,
        className: spec.className,
        keyValues: spec.keyValues,
        useCase: spec.useCase,
      }))}
    />
  ),
}
