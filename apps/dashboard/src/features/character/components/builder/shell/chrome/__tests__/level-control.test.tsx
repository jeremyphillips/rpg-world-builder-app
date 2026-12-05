import { beforeAll, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import {
  characterBuilderLevelMessages,
  createEmptyCharacterBuilderDraft,
  formatFieldMessage,
} from '@rpg/contracts'

import {
  createCampaignPcBuilderContextFixture,
  createStandaloneBuilderContextFixture,
} from '../../../../../lib/fixtures/character-builder-fixtures'
import { CharacterBuilderLevelControl } from '../level-control'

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

describe('CharacterBuilderLevelControl', () => {
  it('renders a fixed campaign entry level badge', () => {
    const context = createCampaignPcBuilderContextFixture()
    const draft = createEmptyCharacterBuilderDraft()

    render(
      <CharacterBuilderLevelControl context={context} draft={draft} onLevelGraphChange={vi.fn()} />,
    )

    expect(
      screen.getByText(formatFieldMessage(characterBuilderLevelMessages.fieldLabel())),
    ).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'About Choose level' })).toBeInTheDocument()
  })

  it('renders a selectable level field for standalone PCs', () => {
    const context = createStandaloneBuilderContextFixture()

    render(
      <CharacterBuilderLevelControl
        context={context}
        draft={createEmptyCharacterBuilderDraft()}
        onLevelGraphChange={vi.fn()}
      />,
    )

    expect(screen.getByRole('combobox', { name: /Choose level/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'About Choose level' })).toBeInTheDocument()
  })

  it('routes level changes through the shell graph handler', async () => {
    const user = userEvent.setup()
    const onLevelGraphChange = vi.fn()
    const context = createStandaloneBuilderContextFixture()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 },
    }

    render(
      <CharacterBuilderLevelControl
        context={context}
        draft={draft}
        onLevelGraphChange={onLevelGraphChange}
      />,
    )

    await user.click(screen.getByRole('combobox', { name: /Choose level/i }))
    await user.click(screen.getByRole('option', { name: '2' }))

    expect(onLevelGraphChange).toHaveBeenCalledWith(2)
  })

  it('shows a pending level while the shell awaits proposal confirmation', () => {
    const context = createStandaloneBuilderContextFixture()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 },
    }

    render(
      <CharacterBuilderLevelControl
        context={context}
        draft={draft}
        pendingLevel={2}
        onLevelGraphChange={vi.fn()}
      />,
    )

    expect(screen.getByRole('combobox', { name: /Choose level/i })).toHaveTextContent('2')
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(
      <CharacterBuilderLevelControl
        context={createStandaloneBuilderContextFixture()}
        draft={createEmptyCharacterBuilderDraft()}
        onLevelGraphChange={vi.fn()}
      />,
    )

    await expectNoAxeViolations(container)
  })
})
