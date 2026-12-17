import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Field } from '../field.client'
import { FieldLayout } from '../field-layout'
import { FormFieldLabel } from '../../../../form/presentation/form-field-label.client'
import {
  FieldControlRegionParticipationMount,
  resolveFieldControlRegionParticipationRender,
} from '../field-control-region-participation.client'

describe('field control region participation renderer', () => {
  it('mounts semantic-only content without an interactive band wrapper', () => {
    const { container } = render(
      <FieldControlRegionParticipationMount
        surface="band"
        controlBand="single-line"
        control={<input aria-label="ignored" />}
        controlBandClassName="band-class"
        participation={{ kind: 'semanticOnly', node: <p>Semantic copy</p> }}
      />,
    )
    expect(
      container.querySelector('[data-field-region-participation="semantic-only"]'),
    ).toBeTruthy()
    expect(container.querySelector('.band-class')).toBeNull()
    expect(screen.getByText('Semantic copy')).toBeInTheDocument()
  })

  it('returns null for absent participation', () => {
    expect(
      resolveFieldControlRegionParticipationRender({
        controlBand: 'single-line',
        control: <input aria-label="X" />,
        controlBandClassName: 'band-class',
        participation: { kind: 'absent' },
      }),
    ).toBeNull()
  })

  it('routes conditional absence through FieldLayout without a control region', () => {
    const { container } = render(
      <Field.Root id="opt" anatomy>
        <FieldLayout
          label={<FormFieldLabel label="Limit" />}
          control={<input aria-label="Limit" />}
          controlParticipation={{ kind: 'absent' }}
        />
      </Field.Root>,
    )
    expect(container.querySelector('[data-field-control-region]')).toBeNull()
    expect(container.querySelector('[data-field-label-region]')).not.toBeNull()
  })

  it('mounts interactive controls with band and participation on the anatomy region', () => {
    const { container } = render(
      <Field.Root id="mode" anatomy>
        <FieldLayout
          label={<Field.Label>Mode</Field.Label>}
          control={<input id="mode" aria-label="Mode" />}
        />
      </Field.Root>,
    )
    const region = container.querySelector('[data-field-control-region]')
    expect(region).toHaveAttribute('data-field-region-participation', 'interactive')
    expect(screen.getByLabelText('Mode')).toBeInTheDocument()
  })

  it('emits participation on settings-style band surfaces', () => {
    const { container } = render(
      <FieldControlRegionParticipationMount
        surface="band"
        controlBand="single-line"
        control={<button type="button">Add</button>}
        wrapControl={false}
        controlBandClassName="settings-band"
      />,
    )
    const mount = container.querySelector('[data-field-region-participation="interactive"]')
    expect(mount).toBeTruthy()
    expect(mount?.querySelector('.settings-band')).toBeTruthy()
  })
})
