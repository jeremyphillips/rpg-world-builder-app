import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm } from 'react-hook-form'

import { FormField } from '../../../components/field/anatomy/form-field'
import { SwitchField } from '../../../components/field/switch-field/switch-field'
import type { FieldConfig } from '../../field-config'
import type { ResolvedFieldRender } from '../field-resolved-render.types'
import { renderRegisteredField } from '../render-registered-field.client'
import type { FieldRegistration } from './field-presence.types'

/**
 * Disposable proof that a registration the production registry does not know
 * still opens and clears through `renderRegisteredField`. Switch stays off
 * `OPTIONAL_DISCLOSURE_COMPATIBLE_FIELD_KINDS`.
 */
const switchProbeRegistration: FieldRegistration<{ label: string }> = {
  value: () => ({
    clearValue: false,
    seedValue: true,
    isPopulated: (value) => value === true,
  }),
  projectControl: (config) => ({ label: config.label }),
  render: ({ control, shell, field }) => (
    <FormField {...shell} id={shell.id} label={control.label} wrapControl={false}>
      <SwitchField
        id={`${shell.id}-switch`}
        label={control.label}
        labelPosition="above"
        checked={field.value === true}
        onCheckedChange={(checked) => field.onChange(checked)}
      />
    </FormField>
  ),
}

const authored = {
  type: 'switch',
  name: 'probe',
  label: 'Probe switch',
  optionalDisclosure: {
    intent: 'add',
    addLabel: 'Add probe',
    removeLabel: 'Remove probe',
  },
} as FieldConfig

const resolved: ResolvedFieldRender = {
  authored,
  config: authored,
  presentationSize: 'md',
  controlSize: 'md',
  hintPosition: 'below-label',
  fullName: 'probe',
  id: 'probe',
}

function ProbeBody() {
  return renderRegisteredField(switchProbeRegistration, resolved)
}

function Probe() {
  const form = useForm({ defaultValues: { probe: false } })
  return (
    <FormProvider {...form}>
      <ProbeBody />
    </FormProvider>
  )
}

describe('optional disclosure extension proof (disposable switch registration)', () => {
  it('adds and removes a switch through renderRegisteredField', async () => {
    const user = userEvent.setup()
    render(<Probe />)

    expect(screen.queryByRole('switch', { name: 'Probe switch' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add probe' }))
    expect(screen.getByRole('switch', { name: 'Probe switch' })).toBeChecked()

    await user.click(screen.getByRole('button', { name: 'Remove probe' }))
    expect(screen.queryByRole('switch', { name: 'Probe switch' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add probe' })).toBeInTheDocument()
  })
})
