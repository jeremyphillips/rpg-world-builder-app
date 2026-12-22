import { useState } from 'react'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'
import { loadSpellcastingProgressionSeed } from '@rpg/catalog/spellcasting-progressions'
import type { SlotProgression } from '@rpg/contracts'

import { createCustomSlotProgression } from '../lib/rules/character-configuration/slot-progression-field.lib'
import { resolveSpellcastingProgressionFormState } from '../lib/rules/character-configuration/spellcasting-progression-form-values'
import { SlotProgressionDialog, type SlotProgressionDialogProps } from './slot-progression-dialog'

const CAP_CONTEXT = { effectiveMaxLevel: 20 }

const SEED_PROGRESSIONS = resolveSpellcastingProgressionFormState(undefined).slotProgressions

const FULL_CASTER = loadSpellcastingProgressionSeed('srd-cc-5.2.1').slotProgressions.find(
  (entry) => entry.id === 'full-caster',
)!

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

function ControlledDialog({
  initialOpen = true,
  onApply = vi.fn(),
  onOpenChange = vi.fn(),
  ...props
}: Partial<SlotProgressionDialogProps> & {
  initialOpen?: boolean
  onApply?: SlotProgressionDialogProps['onApply']
  onOpenChange?: SlotProgressionDialogProps['onOpenChange']
}) {
  const [open, setOpen] = useState(initialOpen)

  return (
    <SlotProgressionDialog
      open={open}
      mode="create"
      existingProgressions={SEED_PROGRESSIONS}
      maxCharacterLevel={20}
      capContext={CAP_CONTEXT}
      onApply={onApply}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen)
        setOpen(nextOpen)
      }}
      {...props}
    />
  )
}

function renderDialog(
  props: Partial<SlotProgressionDialogProps> & {
    initialOpen?: boolean
  } = {},
) {
  const onApply = props.onApply ?? vi.fn()
  const onOpenChange = props.onOpenChange ?? vi.fn()

  const view = render(<ControlledDialog onApply={onApply} onOpenChange={onOpenChange} {...props} />)

  return { onApply, onOpenChange, ...view }
}

describe('SlotProgressionDialog', () => {
  itAxe('has no axe accessibility violations on the details step when open', async () => {
    const { container } = renderDialog()

    expect(screen.getByRole('heading', { name: 'Progression details' })).toBeInTheDocument()
    await expectNoAxeViolations(container)
  })

  itAxe('has no axe accessibility violations on the table step when open', async () => {
    const { container } = renderDialog({
      mode: 'edit',
      progression: FULL_CASTER,
      initialStep: 'table',
    })

    expect(screen.getByRole('heading', { name: 'Full caster' })).toBeInTheDocument()
    await expectNoAxeViolations(container)
  })

  it('advances from details to the table step after a valid progression name', async () => {
    const user = userEvent.setup()
    renderDialog()

    expect(screen.getByRole('heading', { name: 'Progression details' })).toBeInTheDocument()

    await user.type(screen.getByRole('textbox', { name: /Progression name/ }), 'Custom bard track')
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Custom bard track' })).toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: 'Add progression' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Progression details' })).not.toBeInTheDocument()
  })

  it('prompts to discard dirty details when cancel is clicked', async () => {
    const user = userEvent.setup()
    const { onOpenChange } = renderDialog()

    await user.type(screen.getByRole('textbox', { name: /Progression name/ }), 'Unsaved draft')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(await screen.findByRole('alertdialog', { name: 'Discard changes?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Discard' }))

    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })

  it('opens edit mode on the table step for a seeded progression', () => {
    renderDialog({
      mode: 'edit',
      progression: FULL_CASTER,
      initialStep: 'table',
    })

    expect(screen.getByRole('heading', { name: 'Full caster' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Apply changes' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Progression details' })).not.toBeInTheDocument()
  })

  it('keeps create on the details step when the progression name is not unique', async () => {
    const user = userEvent.setup()
    renderDialog()

    await user.type(screen.getByRole('textbox', { name: /Progression name/ }), 'Full caster')

    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled()
    expect(screen.getByRole('heading', { name: 'Progression details' })).toBeInTheDocument()
  })

  it('applies live progression recovery from props in edit mode, not the frozen table shell', async () => {
    const user = userEvent.setup()
    const onApply = vi.fn()

    function EditWithLiveRecovery({ progression }: { progression: typeof FULL_CASTER }) {
      const [open, setOpen] = useState(true)

      return (
        <SlotProgressionDialog
          open={open}
          mode="edit"
          progression={progression}
          existingProgressions={SEED_PROGRESSIONS}
          maxCharacterLevel={20}
          capContext={CAP_CONTEXT}
          initialStep="table"
          onApply={onApply}
          onOpenChange={setOpen}
        />
      )
    }

    const { rerender } = render(<EditWithLiveRecovery progression={FULL_CASTER} />)
    rerender(
      <EditWithLiveRecovery
        progression={{
          ...FULL_CASTER,
          recovery: { minimumRest: 'short' },
        }}
      />,
    )

    expect(FULL_CASTER.recovery.minimumRest).toBe('long')

    const firstLevelSlot = await screen.findByRole('textbox', { name: '1st, level 1' })
    await user.clear(firstLevelSlot)
    await user.type(firstLevelSlot, '3')

    const applyButton = screen.getByRole('button', { name: 'Apply changes' })
    await waitFor(() => {
      expect(applyButton).toBeEnabled()
    })
    await user.click(applyButton)

    await waitFor(() => {
      expect(onApply).toHaveBeenCalledTimes(1)
    })
    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'edit',
        progression: expect.objectContaining({
          id: FULL_CASTER.id,
          recovery: { minimumRest: 'short' },
        }),
      }),
    )
  })

  it('activates Continue when Enter is pressed in the progression name field', async () => {
    const user = userEvent.setup()
    renderDialog()

    const nameField = screen.getByRole('textbox', { name: /Progression name/ })
    await user.type(nameField, 'Enter track{Enter}')

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Enter track' })).toBeInTheDocument()
    })
  })

  it('confirms format change when authored table work would be cleared', async () => {
    const user = userEvent.setup()
    renderDialog()

    await user.type(screen.getByRole('textbox', { name: /Progression name/ }), 'Format demo')
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    await user.click(screen.getByRole('button', { name: 'Override level 1' }))
    const firstLevelSlot = await screen.findByRole('textbox', { name: '1st, level 1' })
    await user.type(firstLevelSlot, '2')

    await user.click(screen.getByRole('button', { name: 'Back' }))

    await user.click(screen.getByRole('radio', { name: /One shared spell level/i }))

    expect(
      await screen.findByRole('alertdialog', { name: 'Change slot format?' }),
    ).toBeInTheDocument()
  })

  it('returns focus to the dialog invoker after discarding changes', async () => {
    const user = userEvent.setup()
    const invokeButton = document.createElement('button')
    invokeButton.type = 'button'
    invokeButton.textContent = 'Invoke progression dialog'
    document.body.append(invokeButton)
    invokeButton.focus()

    renderDialog({ onOpenChange: vi.fn() })

    await user.type(screen.getByRole('textbox', { name: /Progression name/ }), 'Focus return')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await user.click(await screen.findByRole('button', { name: 'Discard' }))

    await waitFor(() => {
      expect(invokeButton).toHaveFocus()
    })

    invokeButton.remove()
  })

  it('opens custom edit on the table step with a path back to details', () => {
    const custom: SlotProgression = createCustomSlotProgression({
      id: 'custom:test-edit',
      label: 'Test custom',
      kind: 'leveled',
    })

    renderDialog({
      mode: 'edit',
      progression: custom,
      existingProgressions: [...SEED_PROGRESSIONS, custom],
      initialStep: 'table',
    })

    expect(screen.getByRole('heading', { name: 'Test custom' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Details' })).toBeInTheDocument()
  })
})
