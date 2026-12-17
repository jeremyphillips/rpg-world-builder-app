import type { CSSProperties } from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import { FieldRow } from '../field-row'
import { TextField } from '../../text-field/text-field'
import { SelectField } from '../../select-field/select-field'

describe('FieldRow', () => {
  it('marks the row container for intrinsic width resolution', () => {
    const { container } = render(
      <FieldRow>
        <TextField id="first" label="First name" />
      </FieldRow>,
    )

    expect(container.firstChild).toHaveAttribute('data-field-row', '')
  })

  it('applies row width classes to intrinsic-width fields', () => {
    render(
      <FieldRow>
        <SelectField
          id="kind"
          label="Kind"
          width="xl"
          placeholder="Choose"
          options={[
            { label: 'Self', value: 'self' },
            { label: 'Distance', value: 'distance' },
          ]}
        />
      </FieldRow>,
    )

    const fieldRoot = screen.getByLabelText('Kind').closest('.ui-field-control--width-xl')
    expect(fieldRoot).toHaveClass('ui-field-control--width-xl')
  })

  it('renders anatomy-grid layout for schema rows', () => {
    const { container } = render(
      <FieldRow
        layout="anatomy-grid"
        className="field-row-anatomy-grid"
        style={{ '--row-cols': '1fr 1fr' } as CSSProperties}
        data-field-row-anatomy=""
      >
        <TextField id="first" label="First name" />
        <TextField id="last" label="Last name" />
      </FieldRow>,
    )

    expect(container.firstChild).toHaveAttribute('data-field-row-anatomy', '')
    expect(container.firstChild).toHaveClass('field-row-anatomy-grid')
    expect(container.firstChild).not.toHaveClass('flex')
  })

  it('renders its child fields side by side with control-edge alignment', () => {
    const { container } = render(
      <FieldRow>
        <TextField id="first" label="First name" />
        <TextField id="last" label="Last name" />
      </FieldRow>,
    )
    expect(screen.getByLabelText('First name')).toBeInTheDocument()
    expect(screen.getByLabelText('Last name')).toBeInTheDocument()
    expect(container.firstChild).toHaveClass('flex')
    expect(container.firstChild).toHaveClass('items-end')
    expect(container.firstChild).not.toHaveClass('grid')
  })

  it('supports start alignment for rows with reserved derived metadata', () => {
    const { container } = render(
      <FieldRow align="start">
        <TextField id="first" label="First name" />
        <TextField id="last" label="Last name" />
      </FieldRow>,
    )

    expect(container.firstChild).toHaveClass('items-start')
    expect(container.firstChild).not.toHaveClass('items-end')
  })

  it('wraps each field’s label + control in three-region anatomy', () => {
    const { container } = render(
      <FieldRow>
        <TextField id="first" label="First name" />
      </FieldRow>,
    )

    const root = container.querySelector('[data-field-anatomy]')
    expect(root).not.toBeNull()
    expect(root?.querySelector('[data-field-label-region]')).toContainElement(
      screen.getByText('First name'),
    )
    expect(root?.querySelector('[data-field-control-region]')).toContainElement(
      screen.getByLabelText('First name'),
    )
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(
      <FieldRow>
        <TextField id="first" label="First name" />
        <TextField id="last" label="Last name" />
      </FieldRow>,
    )
    await expectNoAxeViolations(container)
  })
})
