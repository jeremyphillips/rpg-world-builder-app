import type { Meta, StoryObj } from '@storybook/react-vite'

import { Field } from '../field.client'
import { FieldLayout } from '../field-layout'
import { Input } from '../../primitives/input/input.client'
import { InfoTooltip } from '../../../popover/tooltip.client'

const meta = {
  title: 'Forms/Field',
  component: Field.Root,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Field.Root>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Field.Root id="name" anatomy>
      <FieldLayout
        label={<Field.Label>Character name</Field.Label>}
        control={<Input placeholder="Tasha" />}
      />
    </Field.Root>
  ),
}

export const WithHint: Story = {
  render: () => (
    <Field.Root id="name" hint="Shown to other players." anatomy>
      <FieldLayout
        label={<Field.Label>Character name</Field.Label>}
        control={<Input placeholder="Tasha" />}
      />
    </Field.Root>
  ),
}

export const HintBelowControl: Story = {
  render: () => (
    <Field.Root
      id="name"
      hint="Legacy placement under the control."
      hintPosition="below-control"
      anatomy
    >
      <FieldLayout
        label={<Field.Label>Character name</Field.Label>}
        control={<Input placeholder="Tasha" />}
      />
    </Field.Root>
  ),
}

export const Required: Story = {
  render: () => (
    <Field.Root id="name" required anatomy>
      <FieldLayout
        label={<Field.Label>Character name</Field.Label>}
        control={<Input placeholder="Tasha" />}
      />
    </Field.Root>
  ),
}

export const WithError: Story = {
  render: () => (
    <Field.Root id="name" hint="Shown to other players." error="Name is required." anatomy>
      <FieldLayout
        label={<Field.Label>Character name</Field.Label>}
        control={<Input defaultValue="" />}
      />
    </Field.Root>
  ),
}

export const WithRecommendation: Story = {
  render: () => (
    <Field.Root id="languages" hint="Choose languages this creature understands." anatomy>
      <FieldLayout
        label={<Field.Label>Languages</Field.Label>}
        recommendation={{
          content: (
            <>
              Recommended for this creature type: <span className="font-body-emphasis">Dragon</span>
            </>
          ),
          action: {
            label: '+ Add',
            ariaLabel: 'Add Draconic',
            onClick: () => undefined,
          },
        }}
        control={<Input placeholder="Add language" />}
      />
    </Field.Root>
  ),
}

export const WithInfo: Story = {
  render: () => (
    <Field.Root id="alignment" anatomy>
      <FieldLayout
        label={
          <Field.Label>
            Alignment
            <InfoTooltip aria-label="About alignment">
              A shorthand for your character&apos;s moral compass.
            </InfoTooltip>
          </Field.Label>
        }
        control={<Input placeholder="Neutral" />}
      />
    </Field.Root>
  ),
}
