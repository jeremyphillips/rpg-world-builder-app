import type { Meta, StoryObj } from '@storybook/react-vite'
import { FormProvider, useForm, type Control, type FieldValues } from 'react-hook-form'

import { ClassReferenceTable } from '../../../../stories/semantic-classes/class-reference-table'
import { fieldStackRhythmVariants } from '../../anatomy/field.variants'
import { FieldGroup } from '../field-group'
import { FIELD_GROUP_CHROME_CLASS_SPECS } from '../field-group-chrome.styles'
import { SelectField } from '../../select-field/select-field'
import { TextField } from '../../text-field/text-field'

const sampleFields = (
  <>
    <TextField id="demo-name" label="Name" placeholder="Tasha" />
    <SelectField
      id="demo-class"
      label="Class"
      placeholder="Choose a class"
      options={[
        { label: 'Wizard', value: 'wizard' },
        { label: 'Rogue', value: 'rogue' },
      ]}
    />
  </>
)

const meta = {
  title: 'Forms/Layout/FieldGroup',
  component: FieldGroup,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div className={fieldStackRhythmVariants({ rhythm: 'comfortable' })}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FieldGroup>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    legend: 'Character basics',
    children: sampleFields,
  },
}

export const WithDescription: Story = {
  args: {
    legend: 'Character basics',
    hint: 'These show on your character sheet header.',
    children: <TextField id="char-name-2" label="Name" placeholder="Tasha" />,
  },
}

/** Field-scale subgroup — legend and description match field label and hint type. */
export const FieldScale: Story = {
  args: {
    legend: 'Weapon',
    children: null,
  },
  render: () => (
    <FieldGroup legend="Weapon">
      <TextField id="weapon-name-field-scale" label="Name" placeholder="Longsword" />
      <FieldGroup
        legend="Damage"
        hint="Primary damage dice."
        legendSize="subsection"
        headingScale="field"
      >
        <TextField id="damage-dice-field-scale" label="Dice" placeholder="1d8" />
      </FieldGroup>
    </FieldGroup>
  ),
}

/** Collapsible field-scale subgroup — same type scale, legend disclosure unchanged. */
export const FieldScaleCollapsible: Story = {
  args: {
    legend: 'Advanced options',
    hint: 'Optional tuning for power users.',
    legendSize: 'subsection',
    headingScale: 'field',
    disclosure: { variant: 'legend', defaultOpen: false },
    children: sampleFields,
  },
}

/** Nested subgroup — smaller legend for groups inside another group. */
export const NestedSubgroup: Story = {
  args: {
    legend: 'Weapon',
    children: null,
  },
  render: () => (
    <FieldGroup legend="Weapon">
      <TextField id="weapon-name" label="Name" placeholder="Longsword" />
      <FieldGroup legend="Damage" legendSize="subsection">
        <TextField id="damage-dice" label="Dice" placeholder="1d8" />
      </FieldGroup>
    </FieldGroup>
  ),
}

export const InsetBorder: Story = {
  args: {
    legend: 'Effects & outcomes',
    hint: 'Define what the spell does, then choose when each effect applies.',
    chrome: { variant: 'rail' },
    children: (
      <>
        <FieldGroup legend="Authored effects" legendSize="subsection">
          <TextField id="effect-label" label="Effect label" />
        </FieldGroup>
        <FieldGroup legend="Outcome branches" legendSize="subsection">
          <TextField id="branch-label" label="Branch label" />
        </FieldGroup>
      </>
    ),
  },
}

export const InsetPrimary: Story = {
  args: {
    legend: 'Effects',
    chrome: { variant: 'rail', tone: 'primary' },
    children: <TextField id="inset-primary" label="Effect" />,
  },
}

export const PanelMuted: Story = {
  args: {
    legend: 'Target',
    chrome: { variant: 'panel' },
    children: sampleFields,
  },
}

export const PanelTones: Story = {
  args: {
    legend: 'Panel tones',
    children: null,
  },
  render: () => (
    <div className="flex max-w-lg flex-col gap-8">
      <FieldGroup legend="Subtle (default)" chrome={{ variant: 'panel' }}>
        <TextField id="panel-subtle" label="Field" />
      </FieldGroup>
      <FieldGroup legend="Muted" chrome={{ variant: 'panel', emphasis: 'default' }}>
        <TextField id="panel-muted" label="Field" />
      </FieldGroup>
      <FieldGroup legend="Solid" chrome={{ variant: 'panel', elevation: 'flat' }}>
        <TextField id="panel-solid" label="Field" />
      </FieldGroup>
      <FieldGroup legend="Elevated" chrome={{ variant: 'panel', elevation: 'raised' }}>
        <TextField id="panel-elevated" label="Field" />
      </FieldGroup>
      <FieldGroup legend="Emphasis" chrome={{ variant: 'panel', emphasis: 'strong' }}>
        <TextField id="panel-emphasis" label="Field" />
      </FieldGroup>
      <FieldGroup legend="Informative" chrome={{ variant: 'panel', tone: 'info' }}>
        <TextField id="panel-informative" label="Field" />
      </FieldGroup>
    </div>
  ),
}

export const OutlineTones: Story = {
  args: {
    legend: 'Outline tones',
    children: null,
  },
  render: () => (
    <div className="flex max-w-lg flex-col gap-8">
      <FieldGroup legend="Border (default)" chrome={{ variant: 'outline' }}>
        <TextField id="outline-border" label="Field" />
      </FieldGroup>
      <FieldGroup legend="Primary" chrome={{ variant: 'outline', borderAccent: 'primary' }}>
        <TextField id="outline-primary" label="Field" />
      </FieldGroup>
      <FieldGroup legend="Warning" chrome={{ variant: 'outline', tone: 'warning' }}>
        <TextField id="outline-warning" label="Field" />
      </FieldGroup>
      <FieldGroup legend="Destructive" chrome={{ variant: 'outline', tone: 'destructive' }}>
        <TextField id="outline-destructive" label="Field" />
      </FieldGroup>
    </div>
  ),
}

export const DividerTop: Story = {
  args: {
    legend: 'Weapons',
    chrome: { variant: 'divider', edge: 'top' },
    children: sampleFields,
  },
}

export const DividerBottom: Story = {
  args: {
    legend: 'Defenses',
    chrome: { variant: 'divider', edge: 'bottom' },
    children: sampleFields,
  },
}

export const CalloutInfo: Story = {
  args: {
    legend: 'Hybrid spell',
    hint: 'Resolution progression is authored on the resolution envelope.',
    chrome: { variant: 'callout', tone: 'info' },
    children: <TextField id="callout-field" label="Workaround note" />,
  },
}

export const CalloutWarning: Story = {
  args: {
    legend: 'Incomplete configuration',
    chrome: { variant: 'callout', tone: 'warning' },
    children: <TextField id="warning-field" label="Missing field" />,
  },
}

export const AccentTop: Story = {
  args: {
    legend: 'How it resolves',
    chrome: { variant: 'accent', edge: 'top', tone: 'primary' },
    children: <TextField id="accent-top" label="Method" />,
  },
}

export const AccentLegendRail: Story = {
  args: {
    legend: 'Authored effects',
    legendSize: 'subsection',
    chrome: { variant: 'accent', edge: 'legendRail', tone: 'primary' },
    children: <TextField id="accent-rail" label="Effect" />,
  },
}

export const Collapsible: Story = {
  args: {
    legend: 'Advanced options',
    hint: 'Optional tuning for power users.',
    disclosure: { variant: 'legend', defaultOpen: false },
    children: sampleFields,
  },
}

function SummaryDisclosureDemo() {
  const form = useForm({
    defaultValues: { available: true, visibilityMode: 'all_players' },
  })

  return (
    <FormProvider {...form}>
      <FieldGroup
        id="campaign-access"
        legend="Campaign availability"
        density="compact"
        formControl={form.control as unknown as Control<FieldValues>}
        disclosure={{
          variant: 'inline',
          defaultOpen: false,
          summaryDependsOn: ['available', 'visibilityMode'],
          showDirtySuffix: true,
          resolveSummary: (values) => {
            const detail = values.visibilityMode === 'all_players' ? 'All players' : 'DM only'

            if (!values.available) {
              return {
                status: { label: 'Unavailable', tone: 'warning', indicator: 'inactive' },
                detail,
                secondary: 'Hidden from discovery and selection in this campaign.',
                chrome: { variant: 'accent', tone: 'warning', emphasis: 'faint' },
              }
            }

            return {
              status: { label: 'Available', tone: 'success', indicator: 'dot' },
              detail,
            }
          },
        }}
      >
        <TextField id="demo-available" label="Available in this campaign" />
        <SelectField
          id="demo-visibility"
          label="Player access"
          options={[
            { label: 'All players', value: 'all_players' },
            { label: 'DM only', value: 'dm_only' },
          ]}
        />
      </FieldGroup>
    </FormProvider>
  )
}

function DialogDisclosureDemo() {
  const form = useForm({
    defaultValues: { available: true, visibilityMode: 'all_players' },
  })

  return (
    <FormProvider {...form}>
      <FieldGroup
        id="campaign-access-dialog"
        legend="Campaign availability"
        density="compact"
        formControl={form.control as unknown as Control<FieldValues>}
        disclosure={{
          variant: 'dialog',
          info: 'Controls where this content can be discovered and used.',
          dialogHeadline: 'Campaign availability',
          summaryDependsOn: ['available', 'visibilityMode'],
          showDirtySuffix: true,
          resolveSummary: (values) => {
            const detail = values.visibilityMode === 'all_players' ? 'All players' : 'DM only'

            if (!values.available) {
              return {
                status: { label: 'Unavailable', tone: 'warning', indicator: 'inactive' },
                detail,
                secondary: 'Hidden from discovery and selection in this campaign.',
                chrome: { variant: 'accent', tone: 'warning', emphasis: 'faint' },
              }
            }

            return {
              status: { label: 'Available', tone: 'success', indicator: 'dot' },
              detail,
            }
          },
        }}
      >
        <TextField id="demo-available-dialog" label="Available in this campaign" />
        <SelectField
          id="demo-visibility-dialog"
          label="Player access"
          options={[
            { label: 'All players', value: 'all_players' },
            { label: 'DM only', value: 'dm_only' },
          ]}
        />
      </FieldGroup>
    </FormProvider>
  )
}

export const InlineDisclosure: Story = {
  args: {
    legend: 'Campaign availability',
    children: null,
  },
  render: () => <SummaryDisclosureDemo />,
}

export const DialogDisclosure: Story = {
  args: {
    legend: 'Campaign availability',
    children: null,
  },
  render: () => <DialogDisclosureDemo />,
}

/** Mirrors resolution form Target + How it resolves panels and Effects inset. */
export const ResolutionLayout: Story = {
  args: {
    legend: 'Resolution layout',
    children: null,
  },
  render: () => (
    <div className="flex max-w-xl flex-col gap-6">
      <FieldGroup legend="Target" chrome={{ variant: 'panel' }}>
        <TextField id="resolution-target" label="Target kind" />
        <TextField id="resolution-count" label="Target count" />
      </FieldGroup>
      <FieldGroup legend="How it resolves" chrome={{ variant: 'panel' }}>
        <TextField id="resolution-method" label="Method" />
      </FieldGroup>
      <FieldGroup
        legend="Effects & outcomes"
        hint="Define what the spell does, then choose when each effect applies."
        chrome={{ variant: 'rail' }}
      >
        <FieldGroup legend="Authored effects" legendSize="subsection">
          <TextField id="resolution-effect" label="Effect" />
        </FieldGroup>
        <FieldGroup
          legend="Outcome branches"
          legendSize="subsection"
          hint="Choose which effects apply to each branch."
        >
          <TextField id="resolution-branch" label="Branch" />
        </FieldGroup>
      </FieldGroup>
    </div>
  ),
}

export const ClassReference: Story = {
  tags: ['control-parity'],
  parameters: { semanticClasses: true },
  args: { legend: 'Section chrome', children: null },
  render: () => (
    <ClassReferenceTable
      rows={FIELD_GROUP_CHROME_CLASS_SPECS.map((spec) => ({
        key: spec.key,
        sample: <div data-semantic-class-target className={spec.className} />,
        propsLabel: spec.key,
        className: spec.className,
        keyValues: spec.keyValues,
        useCase: spec.useCase,
      }))}
    />
  ),
}

/** Class-proficiencies-style scan list with top dividers. */
export const LongFormDividers: Story = {
  args: {
    legend: 'Long form dividers',
    children: null,
  },
  render: () => (
    <div className="flex max-w-lg flex-col gap-2">
      <FieldGroup legend="Defenses">{sampleFields}</FieldGroup>
      <FieldGroup legend="Weapons" chrome={{ variant: 'divider', edge: 'top' }}>
        {sampleFields}
      </FieldGroup>
      <FieldGroup legend="Granted skills & tools" chrome={{ variant: 'divider', edge: 'top' }}>
        {sampleFields}
      </FieldGroup>
    </div>
  ),
}
