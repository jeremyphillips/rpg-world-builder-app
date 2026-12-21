import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import { COMPACT_UNSET_PLACEHOLDER } from '../../../../form/config/field-placeholder.lib'
import { SelectField } from '../select-field'

const options = [
  { label: 'Lawful Good', value: 'lg' },
  { label: 'Neutral', value: 'n' },
]

const groupedOptions = [
  {
    kind: 'group' as const,
    label: 'Standard levels',
    options: [
      { label: '1', value: '1' },
      { label: '2', value: '2' },
    ],
  },
  {
    kind: 'group' as const,
    label: 'Epic Destiny Tier',
    options: [{ label: '21', value: '21' }],
  },
]

describe('SelectField', () => {
  it('labels the trigger and shows the placeholder', () => {
    render(<SelectField id="alignment" label="Alignment" placeholder="Choose…" options={options} />)
    const trigger = screen.getByLabelText('Alignment')
    expect(trigger).toHaveTextContent('Choose…')
  })

  it('defaults the placeholder to Choose {label}…', () => {
    render(<SelectField id="alignment" label="Alignment" options={options} />)
    expect(screen.getByLabelText('Alignment')).toHaveTextContent('Choose an alignment…')
  })

  it('renders the error and marks the trigger invalid while keeping below-label hint visible', () => {
    render(
      <SelectField
        id="alignment"
        label="Alignment"
        hint="Pick one."
        error="Required."
        options={options}
      />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Required.')
    expect(screen.getByText('Pick one.')).toBeInTheDocument()
    expect(screen.getByLabelText('Alignment')).toHaveAttribute('aria-invalid', 'true')
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(
      <SelectField id="alignment" label="Alignment" placeholder="Choose…" options={options} />,
    )
    await expectNoAxeViolations(container)
  })

  it('renders grouped options with section labels', () => {
    render(<SelectField id="level" label="Level" placeholder="Choose…" options={groupedOptions} />)
    expect(screen.getByLabelText('Level')).toBeInTheDocument()
  })

  it('shows trailing metadata on the closed trigger', () => {
    render(
      <SelectField
        id="casting"
        label="Spellcasting ability"
        value="int"
        options={[
          {
            kind: 'group',
            label: 'Choose an ability',
            options: [
              {
                label: 'Intelligence',
                value: 'int',
                trailing: { text: 'DC 15', variant: 'strong' },
              },
            ],
          },
        ]}
      />,
    )
    const trigger = screen.getByLabelText('Spellcasting ability')
    expect(trigger).toHaveTextContent('Intelligence')
    expect(trigger).toHaveTextContent('DC 15')
  })

  it('uses compact unset placeholder for digit-sized unset selects', () => {
    render(
      <SelectField
        id="speed"
        label="Speed value"
        digits={3}
        options={[
          { label: '30', value: '30' },
          { label: '60', value: '60' },
        ]}
      />,
    )

    expect(screen.getByLabelText('Speed value')).toHaveTextContent(COMPACT_UNSET_PLACEHOLDER)
  })

  it('keeps full Choose placeholder when presentation overrides digit inference', () => {
    render(
      <SelectField
        id="speed"
        label="Speed value"
        digits={3}
        presentation="default"
        options={[
          { label: '30', value: '30' },
          { label: '60', value: '60' },
        ]}
      />,
    )

    expect(screen.getByLabelText('Speed value')).toHaveTextContent('Choose a speed value…')
  })

  it('applies digit width to the trigger while keeping the field container full width', () => {
    const hint = 'First class level at which this class gains spellcasting'
    const { container } = render(
      <SelectField
        id="level"
        label="Spellcasting level"
        hint={hint}
        digits={2}
        defaultValue="3"
        options={[
          { label: '1', value: '1' },
          { label: '3', value: '3' },
        ]}
      />,
    )

    const trigger = screen.getByLabelText('Spellcasting level')
    expect(trigger).toHaveClass('ui-field-control--trigger-fit')
    expect(trigger.querySelector('[data-select-value-slot]')).toHaveClass(
      'ui-select-value--digits-2',
    )
    expect(container.firstChild).toHaveClass('ui-field-control--width-full')
    expect(screen.getByText(hint)).toBeInTheDocument()
  })

  it('renders label and control on one row when labelPosition is inline', () => {
    render(
      <SelectField
        id="level"
        label="Choose level"
        info="Up to level 20."
        labelPosition="inline"
        digits={2}
        defaultValue="3"
        width="auto"
        options={[
          { label: '1', value: '1' },
          { label: '3', value: '3' },
        ]}
      />,
    )

    const trigger = screen.getByRole('combobox', { name: /Choose level/i })
    const row = trigger.closest('.flex')
    expect(row).toHaveClass('items-center')
    expect(screen.getByRole('button', { name: 'About Choose level' })).toBeInTheDocument()
  })

  itAxe('has no axe accessibility violations with inline layout', async () => {
    const { container } = render(
      <SelectField
        id="level"
        label="Choose level"
        labelPosition="inline"
        digits={2}
        defaultValue="1"
        options={[{ label: '1', value: '1' }]}
      />,
    )
    await expectNoAxeViolations(container)
  })

  it('hides the visible label when labelVisibility is srOnly', () => {
    render(
      <SelectField
        id="limit-kind"
        label="Limit"
        labelVisibility="srOnly"
        placeholder="No limit"
        options={[
          { label: 'Uses', value: 'uses' },
          { label: 'Recharge', value: 'recharge' },
        ]}
      />,
    )
    expect(screen.getByText('Limit').closest('.sr-only')).toBeTruthy()
    expect(screen.getByRole('combobox', { name: 'Limit' })).toBeInTheDocument()
  })

  it('renders label and hint in the left column when labelPosition is settings', () => {
    const hint = 'First class level at which this class gains spellcasting'
    render(
      <SelectField
        id="level"
        label="Spellcasting level"
        hint={hint}
        labelPosition="settings"
        digits={2}
        defaultValue="3"
        options={[
          { label: '1', value: '1' },
          { label: '3', value: '3' },
        ]}
      />,
    )

    const trigger = screen.getByLabelText('Spellcasting level')
    const row = trigger.closest('.grid')
    expect(row).toHaveClass('sm:grid-cols-[minmax(0,1fr)_auto]')
    const label = screen.getByText('Spellcasting level')
    expect(
      label.compareDocumentPosition(screen.getByText(hint)) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(
      screen.getByText(hint).compareDocumentPosition(trigger) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })
})
