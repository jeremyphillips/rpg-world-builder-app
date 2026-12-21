import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

import { JoinedPair } from '../joined-pair-field.client'
import {
  SELECT_CARET_SLOT_DATA_ATTR,
  SELECT_SIZING_LABEL_DATA_ATTR,
  SELECT_VALUE_SLOT_DATA_ATTR,
} from '../../primitives/select/select.client'

describe('JoinedPair', () => {
  it('renders select + label without a chevron on the fixed unit', () => {
    render(
      <JoinedPair.Root aria-label="Speed">
        <JoinedPair.SelectOccupant
          id="speed-value"
          ariaLabel="Speed value"
          value={30}
          options={[
            { value: 30, label: '30' },
            { value: 40, label: '40' },
          ]}
          size="md"
          position="start"
          digits={3}
          onValueChange={vi.fn()}
        />
        <JoinedPair.Divider />
        <JoinedPair.LabelOccupant text="ft." ariaLabel="Speed unit" size="md" />
      </JoinedPair.Root>,
    )

    expect(screen.getByRole('group', { name: 'Speed' })).toHaveClass('ui-field-group--intrinsic')
    expect(screen.getByRole('group', { name: 'Speed' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Speed value' })).toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Speed unit' })).not.toBeInTheDocument()
    expect(screen.getByText('ft.')).toBeInTheDocument()
    expect(screen.getByText('ft.').closest(`[${SELECT_VALUE_SLOT_DATA_ATTR}]`)).toHaveClass(
      'ui-field-group__value-slot--end',
    )
    expect(screen.getByText('ft.').closest('[aria-hidden]')).toHaveClass(
      'ui-field-group__segment--surface-faint',
    )
  })

  it('renders select + select and omits the caret when the unit has one option', () => {
    render(
      <JoinedPair.Root aria-label="Speed">
        <JoinedPair.SelectOccupant
          id="speed-value"
          ariaLabel="Speed value"
          value={30}
          options={[{ value: 30, label: '30' }]}
          size="md"
          position="start"
          digits={3}
          onValueChange={vi.fn()}
        />
        <JoinedPair.Divider />
        <JoinedPair.SelectOccupant
          id="speed-unit"
          ariaLabel="Speed unit"
          value="ft"
          options={[{ value: 'ft', label: 'ft.' }]}
          size="md"
          position="end"
          onValueChange={vi.fn()}
        />
      </JoinedPair.Root>,
    )

    expect(screen.getByRole('combobox', { name: 'Speed value' })).toBeInTheDocument()
    expect(
      screen
        .getByRole('combobox', { name: 'Speed value' })
        .querySelector(`[${SELECT_CARET_SLOT_DATA_ATTR}]`),
    ).toBeInTheDocument()
    const unit = screen.getByRole('combobox', { name: 'Speed unit' })
    expect(unit).toHaveClass('ui-field-group__segment--surface-faint')
    expect(unit.querySelector(`[${SELECT_CARET_SLOT_DATA_ATTR}]`)).not.toBeInTheDocument()
  })

  it('applies grouped digit width and visual slot on start segments', () => {
    render(
      <JoinedPair.Root aria-label="Speed">
        <JoinedPair.SelectOccupant
          id="speed-value"
          ariaLabel="Speed value"
          value={30}
          options={[{ value: 30, label: '30' }]}
          size="md"
          position="start"
          digits={2}
          onValueChange={vi.fn()}
        />
        <JoinedPair.Divider />
        <JoinedPair.LabelOccupant text="ft." ariaLabel="Speed unit" size="md" />
      </JoinedPair.Root>,
    )

    const trigger = screen.getByRole('combobox', { name: 'Speed value' })
    expect(trigger).toHaveClass('ui-field-control--trigger-fit')
    expect(trigger).toHaveClass('ui-field-group__segment')
    expect(trigger.querySelector('[data-select-value-slot]')).toHaveClass(
      'ui-select-value--digits-2',
    )
    expect(trigger.querySelector('[data-select-caret-slot]')).toHaveClass(
      'ui-field-group__caret-slot',
      'ui-field-group__caret-slot--grouped-start',
    )
  })

  it('applies grouped digit width on end segments without grouped-start caret inset', () => {
    render(
      <JoinedPair.Root aria-label="Speed">
        <JoinedPair.SelectOccupant
          id="speed-value"
          ariaLabel="Speed value"
          value={30}
          options={[{ value: 30, label: '30' }]}
          size="md"
          position="start"
          digits={2}
          onValueChange={vi.fn()}
        />
        <JoinedPair.Divider />
        <JoinedPair.SelectOccupant
          id="speed-unit"
          ariaLabel="Speed unit"
          value="ft"
          options={[{ value: 'ft', label: 'ft.' }]}
          size="md"
          position="end"
          digits={2}
          onValueChange={vi.fn()}
        />
      </JoinedPair.Root>,
    )

    const trigger = screen.getByRole('combobox', { name: 'Speed unit' })
    expect(trigger.querySelector('[data-select-caret-slot]')).not.toBeInTheDocument()
    expect(trigger.querySelector(`[${SELECT_VALUE_SLOT_DATA_ATTR}]`)).toHaveClass(
      'ui-field-group__value-slot--end',
    )
    expect(trigger).toHaveClass('ui-field-control--trigger-fit')
    expect(trigger).toHaveClass('ui-field-group__segment--end')
  })

  it('supports sizingLabel on grouped end segments', () => {
    render(
      <JoinedPair.Root aria-label="Wealth">
        <JoinedPair.NumberOccupant
          id="amount"
          ariaLabel="Amount"
          value={10}
          size="md"
          digits={2}
          onValueChange={vi.fn()}
        />
        <JoinedPair.Divider />
        <JoinedPair.SelectOccupant
          id="currency"
          ariaLabel="Currency"
          value="gp"
          options={[
            { value: 'cp', label: 'CP' },
            { value: 'gp', label: 'GP' },
          ]}
          size="md"
          position="end"
          sizingLabel="GP"
          onValueChange={vi.fn()}
        />
      </JoinedPair.Root>,
    )

    const trigger = screen.getByRole('combobox', { name: 'Currency' })
    expect(trigger).toHaveTextContent('GP')
    expect(trigger.querySelector('[data-select-sizing-label]')).toHaveTextContent('GP')
    expect(trigger.querySelector('[data-select-caret-slot]')).toHaveClass(
      'ui-field-group__caret-slot',
    )
  })

  it('renders sizingLabels ghosts on grouped end segments', () => {
    render(
      <JoinedPair.Root aria-label="Wealth">
        <JoinedPair.NumberOccupant
          id="amount"
          ariaLabel="Amount"
          value={10}
          size="md"
          digits={2}
          onValueChange={vi.fn()}
        />
        <JoinedPair.Divider />
        <JoinedPair.SelectOccupant
          id="currency"
          ariaLabel="Currency"
          value="gp"
          options={[
            { value: 'cp', label: 'CP' },
            { value: 'gp', label: 'GP' },
            { value: 'sp', label: 'SP' },
          ]}
          size="md"
          position="end"
          sizingLabels={['CP', 'GP', 'SP']}
          onValueChange={vi.fn()}
        />
      </JoinedPair.Root>,
    )

    const trigger = screen.getByRole('combobox', { name: 'Currency' })
    expect(trigger.querySelectorAll(`[${SELECT_SIZING_LABEL_DATA_ATTR}]`)).toHaveLength(3)
    expect(trigger).toHaveTextContent('GP')
  })

  it('aligns label and end select value slot leading padding', () => {
    const { unmount: unmountLabelPair } = render(
      <JoinedPair.Root aria-label="Speed">
        <JoinedPair.SelectOccupant
          id="speed-value"
          ariaLabel="Speed value"
          value={30}
          options={[{ value: 30, label: '30' }]}
          size="md"
          position="start"
          digits={2}
          onValueChange={vi.fn()}
        />
        <JoinedPair.Divider />
        <JoinedPair.LabelOccupant text="ft." ariaLabel="Speed unit" size="md" />
      </JoinedPair.Root>,
    )

    const labelValueSlot = screen.getByText('ft.').closest(`[${SELECT_VALUE_SLOT_DATA_ATTR}]`)
    expect(labelValueSlot).toHaveClass('ui-field-group__value-slot--end')
    expect(screen.queryByRole('combobox', { name: 'Speed unit' })).not.toBeInTheDocument()
    unmountLabelPair()

    render(
      <JoinedPair.Root aria-label="Wealth">
        <JoinedPair.NumberOccupant
          id="amount"
          ariaLabel="Amount"
          value={10}
          size="md"
          digits={2}
          onValueChange={vi.fn()}
        />
        <JoinedPair.Divider />
        <JoinedPair.SelectOccupant
          id="currency"
          ariaLabel="Currency"
          value="gp"
          options={[
            { value: 'cp', label: 'CP' },
            { value: 'gp', label: 'GP' },
          ]}
          size="md"
          position="end"
          sizingLabel="GP"
          onValueChange={vi.fn()}
        />
      </JoinedPair.Root>,
    )

    const trigger = screen.getByRole('combobox', { name: 'Currency' })
    expect(trigger.querySelector(`[${SELECT_VALUE_SLOT_DATA_ATTR}]`)).toHaveClass(
      'ui-field-group__value-slot--end-slot',
    )
    expect(trigger.querySelector(`[${SELECT_CARET_SLOT_DATA_ATTR}]`)).toHaveClass(
      'ui-field-group__caret-slot',
    )
  })

  it('invokes change handlers with numeric option values', () => {
    const onValueChange = vi.fn()

    render(
      <JoinedPair.Root aria-label="Speed">
        <JoinedPair.SelectOccupant
          id="speed-value"
          ariaLabel="Speed value"
          value={30}
          options={[
            { value: 30, label: '30' },
            { value: 40, label: '40' },
          ]}
          size="md"
          position="start"
          digits={3}
          onValueChange={onValueChange}
        />
        <JoinedPair.Divider />
        <JoinedPair.LabelOccupant text="ft." ariaLabel="Speed unit" size="md" />
      </JoinedPair.Root>,
    )

    const trigger = screen.getByRole('combobox', { name: 'Speed value' })
    expect(trigger).toHaveTextContent('30')
    expect(trigger).not.toHaveClass('pr-3.5')
    expect(trigger.querySelector('[data-select-caret-slot]')).toHaveClass(
      'ui-field-group__caret-slot--grouped-start',
    )
    onValueChange(40)
    expect(onValueChange).toHaveBeenCalledWith(40)
  })
})
