import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import type { BuilderGraphChangePresentation } from '@rpg/contracts'

import { CharacterBuilderGraphChangeConfirmationModal } from '../character-builder-graph-change-confirmation-modal'

const presentation = {
  headline: 'Change class to Wizard?',
  description: 'These selections will be removed.',
  confirmLabel: 'Change class',
  cancelLabel: 'Keep Fighter',
  lossGroups: [
    {
      categoryLabel: 'Skills',
      lines: ['Athletics (Fighter)'],
    },
  ],
} satisfies BuilderGraphChangePresentation

describe('CharacterBuilderGraphChangeConfirmationModal', () => {
  it('focuses Cancel for a removal and dismisses on Escape', async () => {
    const onOpenChange = vi.fn()
    const onConfirm = vi.fn()
    render(
      <CharacterBuilderGraphChangeConfirmationModal
        open
        presentation={{
          ...presentation,
          headline: 'Remove Champion?',
          cancelLabel: 'Cancel',
          confirmLabel: 'Remove subclass',
        }}
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
      />,
    )
    expect(await screen.findByRole('button', { name: 'Cancel' })).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('routes confirm and cancel through the shell handlers', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onConfirm = vi.fn()

    render(
      <CharacterBuilderGraphChangeConfirmationModal
        open
        presentation={presentation}
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
      />,
    )

    expect(screen.getByText('Change class to Wizard?')).toBeInTheDocument()
    expect(screen.getByText('Athletics (Fighter)')).toBeInTheDocument()

    expect(screen.getByRole('button', { name: 'Keep Fighter' })).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Keep Fighter' }))
    expect(onOpenChange).toHaveBeenCalledWith(false)

    await user.click(screen.getByRole('button', { name: 'Change class' }))
    expect(onConfirm).toHaveBeenCalled()
  })
})
