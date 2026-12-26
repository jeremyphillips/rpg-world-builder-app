/**
 * @vitest-environment jsdom
 */
import { useEffect } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it } from 'vitest'
import { useFormContext, type UseFormReturn } from 'react-hook-form'

import { TestFormShell } from '@/test/form-shell'
import { makeContentFormCtx } from '../../lib/fixtures/content-form-ctx'
import { ClassFeaturesTab } from './class-features-tab'

beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false
    HTMLElement.prototype.setPointerCapture = () => {}
    HTMLElement.prototype.releasePointerCapture = () => {}
  }
})

type FeatureRow = {
  id: string
  kind: 'spellcasting' | 'custom'
  name: string
  level: number | string
  available: boolean
  grantGroups: never[]
  intro?: string
  description?: string
}

const spellcasting: FeatureRow = {
  id: 'spellcasting',
  kind: 'spellcasting',
  name: 'Spellcasting',
  level: '1',
  available: true,
  grantGroups: [],
  intro: '<p>As a student of arcane magic, you have learned to cast spells.</p>',
}

const rage: FeatureRow = {
  id: 'rage',
  kind: 'custom',
  name: 'Rage',
  level: '1',
  available: true,
  grantGroups: [],
  description: '',
}

function FormApiCapture({ onReady }: { onReady: (form: UseFormReturn) => void }) {
  const form = useFormContext()
  const dirty = form.formState.isDirty
  useEffect(() => {
    onReady(form)
  }, [form, onReady])
  return <output data-testid="form-dirty">{String(dirty)}</output>
}

function featureIndex(form: UseFormReturn, id: string): number {
  const features = form.getValues('features') as FeatureRow[]
  const index = features.findIndex((row) => row.id === id)
  if (index < 0) throw new Error(`missing feature ${id}`)
  return index
}

function renderFeatures(features: FeatureRow[]) {
  let form: UseFormReturn | undefined
  render(
    <TestFormShell defaultValues={{ name: 'Wizard', slug: 'wizard', features }}>
      <FormApiCapture onReady={(next) => (form = next)} />
      <ClassFeaturesTab formCtx={makeContentFormCtx()} />
    </TestFormShell>,
  )
  return {
    get form() {
      if (!form) throw new Error('form was not ready')
      return form
    },
  }
}

async function openSpellcastingAvailabilityDialog(user: ReturnType<typeof userEvent.setup>) {
  const actionsButtons = screen.getAllByRole('button', { name: /Actions for /i })
  await user.click(actionsButtons[actionsButtons.length - 1]!)
  await user.click(screen.getByRole('menuitem', { name: 'Campaign availability' }))
  return within(await screen.findByRole('dialog', { name: 'Campaign availability' }))
}

async function toggleSelectedAvailabilityInOverflowMenu(user: ReturnType<typeof userEvent.setup>) {
  const actionsButtons = screen.getAllByRole('button', { name: /Actions for /i })
  await user.click(actionsButtons[actionsButtons.length - 1]!)
  await user.click(screen.getByRole('switch', { name: 'Available in campaign' }))
}

describe('ClassFeaturesTab availability', () => {
  it('confirms before a wizard spellcasting feature becomes unavailable', async () => {
    const user = userEvent.setup()
    const harness = renderFeatures([spellcasting])

    expect(
      screen.getByText('Optional introductory text shown before the generated rules.'),
    ).toBeInTheDocument()

    const dialog = await openSpellcastingAvailabilityDialog(user)
    await user.click(dialog.getByRole('switch', { name: 'Available in this campaign' }))

    expect(await screen.findByRole('alertdialog')).toHaveAccessibleName(
      'Make Spellcasting unavailable?',
    )
    const spellcastingIndex = featureIndex(harness.form, 'spellcasting')
    expect(harness.form.getValues(`features.${spellcastingIndex}.available`)).toBe(true)
    expect(screen.getByTestId('form-dirty')).toHaveTextContent('false')

    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(harness.form.getValues(`features.${spellcastingIndex}.available`)).toBe(true)
    expect(screen.getByTestId('form-dirty')).toHaveTextContent('false')
    expect(dialog.getByRole('switch', { name: 'Available in this campaign' })).toBeChecked()

    await user.click(dialog.getByRole('switch', { name: 'Available in this campaign' }))
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Make unavailable',
      }),
    )

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(harness.form.getValues(`features.${spellcastingIndex}.available`)).toBe(true)
    expect(screen.getByTestId('form-dirty')).toHaveTextContent('false')
    expect(dialog.getByRole('switch', { name: 'Available in this campaign' })).not.toBeChecked()

    await user.click(screen.getByRole('button', { name: 'Apply' }))

    expect(harness.form.getValues(`features.${spellcastingIndex}.available`)).toBe(false)
    expect(screen.getByTestId('form-dirty')).toHaveTextContent('true')
  })

  it('writes a custom feature availability change without a confirm dialog', async () => {
    const user = userEvent.setup()
    const harness = renderFeatures([rage])

    await toggleSelectedAvailabilityInOverflowMenu(user)

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    const rageIndex = featureIndex(harness.form, 'rage')
    expect(harness.form.getValues(`features.${rageIndex}.available`)).toBe(false)
    expect(screen.getByTestId('form-dirty')).toHaveTextContent('true')
  })

  it('follows the selected row when switching from spellcasting to a custom feature', async () => {
    const user = userEvent.setup()
    const harness = renderFeatures([spellcasting, rage])
    const list = within(screen.getByRole('navigation', { name: 'Features' }))

    await user.click(list.getByRole('button', { name: /Rage/i }))
    await toggleSelectedAvailabilityInOverflowMenu(user)

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(harness.form.getValues(`features.${featureIndex(harness.form, 'rage')}.available`)).toBe(
      false,
    )
    expect(
      harness.form.getValues(`features.${featureIndex(harness.form, 'spellcasting')}.available`),
    ).toBe(true)
  })
})
