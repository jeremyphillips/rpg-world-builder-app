import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { useCharacterBuilderStore } from '../../../../../hooks/use-character-builder-store'
import { CharacterBuilderDraftRestore } from '../draft-restore'

vi.mock('../../../../../hooks/use-character-builder-store', () => ({
  useCharacterBuilderStore: vi.fn(),
}))

const mockUseCharacterBuilderStore = vi.mocked(useCharacterBuilderStore)

const context = {
  channel: 'build' as const,
  surface: 'dashboard' as const,
  characterKind: 'pc' as const,

  rulesScope: { type: 'ruleset' as const, rulesetId: 'srd-cc-5.2.1' as const },
  ownershipTarget: { type: 'user' as const },
}

describe('CharacterBuilderDraftRestore', () => {
  it('shows the restore affordance when a pending draft exists', async () => {
    const onContinue = vi.fn()
    const onDiscard = vi.fn()

    mockUseCharacterBuilderStore.mockImplementation((_ctx, selector) =>
      selector({
        hasPendingRestore: true,
      } as never),
    )

    render(
      <CharacterBuilderDraftRestore
        context={context as never}
        onContinue={onContinue}
        onDiscard={onDiscard}
      />,
    )

    expect(screen.getByText('Continue your character?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continue previous draft' })).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: 'Continue previous draft' }))
    expect(onContinue).toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Start over' }))
    expect(onDiscard).toHaveBeenCalled()
  })
})
