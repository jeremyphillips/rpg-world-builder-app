import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { FormItems } from '@rpg/ui/form'

import { ClassSpellcastingFeatureAvailabilityField } from './class-spellcasting-feature-availability-field'
import { buildSpellcastingFeatureAvailabilityFormFields } from '../lib/class-spellcasting-feature-availability-form-fields'

function AvailabilityHarness({
  available = true,
  namePrefix = 'features.0',
}: {
  available?: boolean
  namePrefix?: string
}) {
  const form = useForm({
    defaultValues: {
      features: [{ available }],
    },
  })

  const watchedAvailable = useWatch({
    control: form.control,
    name: `${namePrefix}.available` as 'features.0.available',
  })

  return (
    <FormProvider {...form}>
      <ClassSpellcastingFeatureAvailabilityField namePrefix={namePrefix} />
      <output data-testid="available-value">{String(watchedAvailable)}</output>
    </FormProvider>
  )
}

describe('ClassSpellcastingFeatureAvailabilityField', () => {
  it('confirms before turning availability off and cancel leaves the form value unchanged', async () => {
    const user = userEvent.setup()
    render(<AvailabilityHarness available />)

    expect(screen.getByRole('switch', { name: 'Available in this campaign' })).toBeChecked()
    expect(screen.getByTestId('available-value')).toHaveTextContent('true')

    await user.click(screen.getByRole('switch', { name: 'Available in this campaign' }))

    expect(await screen.findByRole('alertdialog')).toHaveAccessibleName(
      'Make Spellcasting unavailable?',
    )
    expect(screen.getByTestId('available-value')).toHaveTextContent('true')

    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'Available in this campaign' })).toBeChecked()
    expect(screen.getByTestId('available-value')).not.toHaveTextContent('false')
  })

  it('confirms inside the campaign availability dialog before persisting false', async () => {
    const user = userEvent.setup()
    const namePrefix = 'features.0'

    function DialogHarness() {
      const form = useForm({
        defaultValues: {
          features: [{ available: true }],
        },
      })
      const watchedAvailable = useWatch({
        control: form.control,
        name: `${namePrefix}.available`,
      })

      return (
        <FormProvider {...form}>
          <FormItems
            idPrefix="class-feature-availability"
            namePrefix={namePrefix}
            items={buildSpellcastingFeatureAvailabilityFormFields('feature-1', namePrefix)}
          />
          <output data-testid="available-value">{String(watchedAvailable)}</output>
        </FormProvider>
      )
    }

    render(<DialogHarness />)

    await user.click(screen.getByRole('button', { name: 'Campaign availability' }))

    expect(screen.getByRole('dialog', { name: 'Campaign availability' })).toBeInTheDocument()

    await user.click(screen.getByRole('switch', { name: 'Available in this campaign' }))

    expect(await screen.findByRole('alertdialog')).toHaveAccessibleName(
      'Make Spellcasting unavailable?',
    )
    expect(screen.getByTestId('available-value')).toHaveTextContent('true')

    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByTestId('available-value')).not.toHaveTextContent('false')
    expect(screen.getByRole('dialog', { name: 'Campaign availability' })).toBeInTheDocument()
  })
})
