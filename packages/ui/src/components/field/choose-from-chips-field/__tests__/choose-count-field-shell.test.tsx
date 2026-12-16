import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'

import { FieldRow } from '../../groups/field-row'
import { InlineSentenceField } from '../../inline-sentence-field/inline-sentence-field.client'
import { SelectField } from '../../select-field/select-field'

describe('ChooseCountFieldShell', () => {
  it('applies row width tokens to inline sentence fieldsets', () => {
    render(
      <FieldRow>
        <SelectField
          id="sense-type"
          label="Sense type"
          width="2/3"
          options={[{ label: 'Darkvision', value: 'darkvision' }]}
        />
        <InlineSentenceField
          id="sense-range"
          label="Range"
          width="1/3"
          segments={[
            {
              kind: 'select',
              name: 'senseRange',
              options: [{ label: '60', value: '60' }],
            },
            { kind: 'text', value: 'ft.', tone: 'label' },
          ]}
          controls={[
            {
              kind: 'select',
              id: 'sense-range-select',
              name: 'senseRange',
              value: '60',
              options: [{ label: '60', value: '60' }],
              ariaLabel: 'Range',
            },
          ]}
        />
      </FieldRow>,
    )

    const senseTypeRoot = screen
      .getByLabelText('Sense type')
      .closest('.ui-field-control--width-2\\/3')
    const rangeRoot = screen
      .getByRole('combobox', { name: 'Range' })
      .closest('.ui-field-control--width-1\\/3')

    expect(senseTypeRoot).toHaveClass('ui-field-control--width-2/3')
    expect(rangeRoot).toHaveClass('ui-field-control--width-1/3')
  })
})
