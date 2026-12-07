import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Form, isContainer } from '@rpg/ui/form'
import { beforeAll, describe, expect, it, vi, afterEach } from 'vitest'
import { z } from 'zod'

import * as resolutionChangeConfirm from '../../hooks/use-resolution-change-confirm'
import { RESOLUTION_FIELD_LABELS } from './resolution-form-labels'
import { resolutionHowItResolvesSlot } from './resolution-form-slots'
import {
  createDefaultResolutionFormValues,
  createDefaultSavingThrowResolutionFormValues,
} from './resolution-form-values'
import { optionalResolutionFormSchema } from './resolution-form-schema'

const schema = z.object({
  resolution: optionalResolutionFormSchema,
})

beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false
    HTMLElement.prototype.setPointerCapture = () => {}
    HTMLElement.prototype.releasePointerCapture = () => {}
  }
  if (!HTMLElement.prototype.scrollIntoView) {
    HTMLElement.prototype.scrollIntoView = () => {}
  }
})

function HowItResolvesHarness({
  defaultResolution,
}: {
  defaultResolution: ReturnType<typeof createDefaultResolutionFormValues>
}) {
  return (
    <Form
      schema={schema}
      fields={[resolutionHowItResolvesSlot()]}
      defaultValues={{ resolution: defaultResolution }}
      onSubmit={vi.fn()}
    />
  )
}

describe('resolutionHowItResolvesSlot', () => {
  it('declares a group slot with items instead of legacy render', () => {
    const slot = resolutionHowItResolvesSlot()

    expect(slot).toMatchObject({
      kind: 'slot',
      composition: 'group',
      name: '_resolutionHowItResolves',
    })
    expect(slot).not.toHaveProperty('render')
    expect(isContainer(slot) && slot.kind === 'slot' && slot.composition === 'group').toBe(true)
    if (!isContainer(slot) || slot.kind !== 'slot' || slot.composition !== 'group') return
    expect(Array.isArray(slot.items)).toBe(true)
    if (!Array.isArray(slot.items)) return
    const row = slot.items[0]
    expect(row).toMatchObject({ kind: 'row' })
  })

  it('does not use space-y rhythm overrides on migrated surfaces', () => {
    let dashboardRoot = dirname(fileURLToPath(import.meta.url))
    for (let index = 0; index < 6; index += 1) {
      dashboardRoot = dirname(dashboardRoot)
    }
    const paths = [
      'features/content/spells/resolution/lib/form/resolution-form-slots.ts',
      'features/content/spells/resolution/components/method/spell-resolution-method-select.tsx',
      'features/content/spells/resolution/components/method/spell-resolution-application-pattern-select.tsx',
    ]
    for (const relativePath of paths) {
      const source = readFileSync(join(dashboardRoot, relativePath), 'utf8')
      expect(source, relativePath).not.toMatch(/\bspace-y-/)
    }
  })

  describe('interactive bindings', () => {
    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('routes method changes through requestResolutionChange', async () => {
      const requestResolutionChange = vi.fn()
      vi.spyOn(resolutionChangeConfirm, 'useResolutionEditorContext').mockReturnValue({
        requestResolutionChange,
        notice: null,
        clearNotice: vi.fn(),
      })

      const user = userEvent.setup()
      render(<HowItResolvesHarness defaultResolution={createDefaultResolutionFormValues()} />)

      const methodSelect = await screen.findByRole('combobox', {
        name: RESOLUTION_FIELD_LABELS.method,
      })
      await user.click(methodSelect)
      await user.click(await screen.findByRole('option', { name: 'Saving throw' }))

      expect(requestResolutionChange).toHaveBeenCalledWith({
        field: 'methodOption',
        value: 'saving-throw',
      })
    })

    it('routes application pattern changes through requestResolutionChange', async () => {
      const requestResolutionChange = vi.fn()
      vi.spyOn(resolutionChangeConfirm, 'useResolutionEditorContext').mockReturnValue({
        requestResolutionChange,
        notice: null,
        clearNotice: vi.fn(),
      })

      const user = userEvent.setup()
      render(<HowItResolvesHarness defaultResolution={createDefaultResolutionFormValues()} />)

      const patternSelect = await screen.findByRole('combobox', {
        name: RESOLUTION_FIELD_LABELS.applicationPattern,
      })
      await user.click(patternSelect)
      await user.click(await screen.findByRole('option', { name: 'Projectiles' }))

      expect(requestResolutionChange).toHaveBeenCalledWith({
        field: 'applicationPatternKind',
        value: 'projectiles',
      })
    })

    it('shows save ability only for saving-throw method', async () => {
      const attack = createDefaultResolutionFormValues()
      const { unmount } = render(<HowItResolvesHarness defaultResolution={attack} />)

      await waitFor(() => {
        expect(
          screen.getByRole('combobox', { name: RESOLUTION_FIELD_LABELS.method }),
        ).toBeInTheDocument()
      })
      expect(
        screen.queryByRole('combobox', { name: RESOLUTION_FIELD_LABELS.saveAbility }),
      ).not.toBeInTheDocument()
      unmount()

      const savingThrow = createDefaultSavingThrowResolutionFormValues()
      render(<HowItResolvesHarness defaultResolution={savingThrow} />)

      await waitFor(() => {
        expect(
          screen.getByRole('combobox', { name: RESOLUTION_FIELD_LABELS.saveAbility }),
        ).toBeInTheDocument()
      })
    })
  })
})
