import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import { FieldRowAnatomyProvider } from '../../anatomy/field-row-anatomy.context'
import { SwitchField } from '../switch-field'

describe('SwitchField', () => {
  it('applies field size to the label via the root presentation host', () => {
    render(<SwitchField id="notify" label="Email reminders" size="sm" />)
    const label = screen.getByText('Email reminders').closest('label')
    expect(label).toHaveClass('ui-field-label', 'ui-field-label--placement-inlineSwitch')
    const root = label?.closest('[data-field-presentation-size]')
    expect(root).toHaveAttribute('data-field-presentation-size', 'sm')
  })

  it('keeps inline label on ui-field-label only', () => {
    render(<SwitchField id="notify" label="Email reminders" />)
    const label = screen.getByText('Email reminders').closest('label')
    expect(label).not.toBeNull()
    expect(label).toHaveClass('ui-field-label', 'ui-field-label--placement-inlineSwitch')
    expect(label).not.toHaveClass('text-style-field-label')
    expect(label).not.toHaveClass('font-normal')
  })

  it('toggles via its associated label', async () => {
    const user = userEvent.setup()
    const onCheckedChange = vi.fn()
    render(<SwitchField id="notify" label="Email reminders" onCheckedChange={onCheckedChange} />)
    await user.click(screen.getByLabelText('Email reminders'))
    expect(onCheckedChange).toHaveBeenCalledWith(true)
  })

  it('exposes the switch role with its label', () => {
    render(<SwitchField id="notify" label="Email reminders" />)
    expect(screen.getByRole('switch', { name: 'Email reminders' })).toBeInTheDocument()
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(<SwitchField id="notify" label="Email reminders" />)
    await expectNoAxeViolations(container)
  })

  it('renders the label above the switch when labelPosition is above', () => {
    render(<SwitchField id="notify" label="Email reminders" labelPosition="above" />)
    const switchControl = screen.getByRole('switch', { name: 'Email reminders' })
    const label = screen.getByText('Email reminders')
    expect(
      label.compareDocumentPosition(switchControl) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('does not toggle when clicking the hint beside a shorter label', async () => {
    const user = userEvent.setup()
    const onCheckedChange = vi.fn()
    const hint = 'When off, characters cannot take levels in additional classes.'
    render(
      <SwitchField
        id="multiclass"
        label="Allow multiclassing"
        hint={hint}
        onCheckedChange={onCheckedChange}
      />,
    )
    await user.click(screen.getByText(hint))
    expect(onCheckedChange).not.toHaveBeenCalled()
  })

  it('stacks inline label and hint in the same column beside the switch', () => {
    const { container } = render(
      <SwitchField
        id="multiclass"
        label="Allow multiclassing"
        hint="When off, characters cannot take levels in additional classes."
      />,
    )
    const label = screen.getByText('Allow multiclassing').closest('label')
    const hint = screen.getByText('When off, characters cannot take levels in additional classes.')
    const textColumn = hint.parentElement

    expect(textColumn).not.toBeNull()
    expect(textColumn).toHaveClass('flex', 'flex-col', 'gap-0.5', 'min-w-0', 'flex-1')
    expect(textColumn).toContainElement(hint)
    expect(textColumn).toContainElement(label)
    const row = textColumn?.parentElement
    expect(row).toHaveClass('flex', 'gap-2')
    expect(row?.firstElementChild).toHaveClass('flex', 'h-5', 'shrink-0', 'items-center')
    expect(container.querySelector('[data-field-control-region]')).not.toBeNull()
    expect(container.querySelector('[data-field-anatomy]')).not.toBeNull()
  })

  it('renders label and hint in the left column when labelPosition is settings', () => {
    const hint = 'Cap total character level for this species.'
    render(
      <SwitchField
        id="level-cap"
        label="Limit max character level"
        hint={hint}
        labelPosition="settings"
      />,
    )

    const switchControl = screen.getByRole('switch', { name: 'Limit max character level' })
    const row = switchControl.closest('.grid')
    expect(row).toHaveClass('sm:grid-cols-[minmax(0,1fr)_auto]')
    const label = screen.getByText('Limit max character level')
    expect(
      label.compareDocumentPosition(screen.getByText(hint)) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(
      screen.getByText(hint).compareDocumentPosition(switchControl) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  itAxe('has no axe accessibility violations with settings layout', async () => {
    const { container } = render(
      <SwitchField
        id="level-cap"
        label="Limit max character level"
        hint="Cap total character level for this species."
        labelPosition="settings"
      />,
    )
    await expectNoAxeViolations(container)
  })

  it('uses a content-sized control band without single-line min-height', () => {
    const { container } = render(<SwitchField id="notify" label="Email reminders" />)
    const band = container.querySelector('[data-field-control-region] > div')
    expect(band).not.toBeNull()
    expect(band).toHaveClass('ui-field-control-band', 'ui-field-control-band--content-sized')
    expect(band).not.toHaveClass('ui-field-control-band--single-line')
    expect(band).not.toHaveClass('min-h-9', 'min-h-0', 'h-auto', 'items-start', 'items-center')
  })

  it('uses a single-line control band inside anatomy rows', () => {
    const { container } = render(
      <FieldRowAnatomyProvider>
        <SwitchField id="prepared" label="Always prepared" />
      </FieldRowAnatomyProvider>,
    )
    const band = container.querySelector('[data-field-control-region] > div')
    expect(band).toHaveClass(
      'ui-field-control-band',
      'ui-field-control-band--single-line',
      'ui-field-control-band--md',
    )
    expect(band).not.toHaveClass('ui-field-control-band--content-sized')
    expect(band).not.toHaveClass('min-h-9', 'min-h-0', 'items-center')
  })
})
