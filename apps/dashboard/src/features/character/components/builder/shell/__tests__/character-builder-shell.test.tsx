import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import * as builderFormContinueRegistry from '../../../../lib/builder/builder-form-continue-registry'
import type { ReactElement } from 'react'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import {
  characterBuilderValidationMessages,
  createEmptyCharacterBuilderDraft,
  createPersistedCharacterBuilderState,
  formatFieldMessage,
  resolveCharacterBuilderDraftKey,
} from '@rpg/contracts'

import { sessionQueryKey } from '@/features/auth'
import {
  renderWithProviders,
  makeTestQueryClient,
  type RenderWithProvidersOptions,
} from '@/test/render'
import { makeAuthMe, makeSessionUser } from '@/test/fixtures/session'

import { createCharacterBuilderHostProps } from '../../../../lib/fixtures/character-builder-fixtures'
import type { BuilderSessionGraphResult } from '../../../../session/apply-builder-session-edit.lib'
import { resetCharacterBuilderStoreCache } from '../../../../store/character-builder-store'
import { CharacterBuilderShell } from '../character-builder-shell'
import * as stepContentModule from '../internal/step-content'

async function assignStrengthScore(score: number) {
  await userEvent.click(
    screen.getByRole('button', {
      name: /Choose Strength score/i,
    }),
  )
  await userEvent.click(screen.getByRole('radio', { name: String(score) }))
}

function installSessionStorageMock(): void {
  const storage = new Map<string, string>()
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => {
      storage.set(key, value)
    },
    removeItem: (key: string) => {
      storage.delete(key)
    },
    clear: () => {
      storage.clear()
    },
  })
}

function renderShell(
  ui: ReactElement,
  options: Omit<RenderWithProvidersOptions, 'queryClient'> & {
    userId?: string
  } = {},
) {
  const queryClient = makeTestQueryClient()
  queryClient.setQueryData(
    sessionQueryKey,
    makeAuthMe(makeSessionUser({ id: options.userId ?? 'u1' })),
  )

  return renderWithProviders(ui, {
    ...options,
    queryClient,
  })
}

describe('CharacterBuilderShell', () => {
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

  beforeEach(() => {
    installSessionStorageMock()
    sessionStorage.clear()
    resetCharacterBuilderStoreCache()
  })

  it('renders the builder chrome and navigates between steps', async () => {
    const hostProps = createCharacterBuilderHostProps()

    renderShell(<CharacterBuilderShell {...hostProps} />)

    expect(await screen.findByRole('heading', { name: 'New character' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Identity' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Exit' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /^Species/ }))
    expect(screen.getByRole('heading', { name: 'Species' })).toBeInTheDocument()
  })

  itAxe('has no axe accessibility violations once hydrated', async () => {
    const hostProps = createCharacterBuilderHostProps()

    const { container } = renderShell(<CharacterBuilderShell {...hostProps} />)

    await screen.findByRole('button', { name: 'Continue' })
    await expectNoAxeViolations(container)
  })

  it('restores identity fields after continuing a persisted draft', async () => {
    const hostProps = createCharacterBuilderHostProps()
    const context = hostProps.context
    const draftScope = {
      kind: 'standalone' as const,
      userId: 'u1',
      rulesetId: context.rulesetId,
      characterKind: 'pc' as const,
    }
    const persistedDraft = {
      ...createEmptyCharacterBuilderDraft(),
      identity: { name: 'Verna', narrative: { personalityTraits: ['Steady'] } },
      currentStepId: 'identity' as const,
      touchedStepIds: ['identity' as const],
    }

    sessionStorage.setItem(
      resolveCharacterBuilderDraftKey(draftScope, { surface: 'dashboard' }),
      JSON.stringify({
        state: createPersistedCharacterBuilderState(persistedDraft, draftScope),
        version: 0,
      }),
    )

    renderShell(<CharacterBuilderShell {...hostProps} />, {
      userId: 'u1',
    })

    expect(await screen.findByText('Continue your character?')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Continue previous draft' }))

    expect(await screen.findByDisplayValue('Verna')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Steady')).toBeInTheDocument()
  })

  it('shows validation alert and rail error when Continue fails on abilities', async () => {
    const hostProps = createCharacterBuilderHostProps()

    renderShell(<CharacterBuilderShell {...hostProps} />)

    await screen.findByRole('heading', { name: 'Identity' })
    const stepRail = screen.getByRole('navigation', { name: 'Character builder steps' })
    await userEvent.click(within(stepRail).getByRole('button', { name: /Abilities/i }))

    await screen.findByRole('heading', { name: 'Abilities', level: 2 })
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))

    const stepAlerts = screen
      .getAllByRole('alert')
      .filter((alert) => alert.textContent?.includes('Assign a score to every ability.'))
    expect(stepAlerts.length).toBeGreaterThan(0)
    expect(stepAlerts[0]).toHaveTextContent(
      formatFieldMessage(characterBuilderValidationMessages.completeRequiredFields()),
    )
    expect(screen.getByRole('heading', { name: 'Abilities', level: 2 })).toBeInTheDocument()
    expect(
      within(stepRail).getByRole('button', { name: /Abilities, has blocking validation issues/i }),
    ).toBeInTheDocument()
  })

  it('keeps ability scores when navigating away via the step rail without submitting', async () => {
    const hostProps = createCharacterBuilderHostProps()

    renderShell(<CharacterBuilderShell {...hostProps} />)

    await screen.findByRole('heading', { name: 'Identity' })
    const stepRail = screen.getByRole('navigation', { name: 'Character builder steps' })
    await userEvent.click(within(stepRail).getByRole('button', { name: /Abilities/i }))

    await assignStrengthScore(15)

    await userEvent.click(within(stepRail).getByRole('button', { name: /Review/i }))

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Review' })).toBeInTheDocument()
    })

    await userEvent.click(within(stepRail).getByRole('button', { name: /Abilities/i }))

    await waitFor(() => {
      expect(screen.getByLabelText('Strength score 15')).toBeInTheDocument()
    })
  })

  it('docks the footer inside the middle form column only', async () => {
    const hostProps = createCharacterBuilderHostProps()

    renderShell(<CharacterBuilderShell {...hostProps} />)

    await screen.findByRole('button', { name: 'Continue' })

    const footer = screen.getByRole('toolbar', { name: 'Form actions' })
    expect(footer.closest('.dash-character-builder__form')).toBeTruthy()
    expect(
      screen.getByRole('navigation', { name: 'Character builder steps' }),
    ).not.toContainElement(footer)
    expect(screen.getByRole('complementary')).not.toContainElement(footer)
  })

  it('forwards applyGraphChange session results to step content', async () => {
    let wiredApplyGraphChange:
      | ((change: { type: 'setLevel'; level: number }) => BuilderSessionGraphResult)
      | undefined

    const stepContentSpy = vi
      .spyOn(stepContentModule, 'CharacterBuilderStepContent')
      .mockImplementation((props) => {
        wiredApplyGraphChange = props.applyGraphChange
        return null
      })

    try {
      const hostProps = createCharacterBuilderHostProps()
      renderShell(<CharacterBuilderShell {...hostProps} />)
      await screen.findByRole('heading', { name: 'New character' })

      expect(wiredApplyGraphChange).toBeTypeOf('function')
      const result = wiredApplyGraphChange!({ type: 'setLevel', level: 1 })
      expect(result).toEqual({ kind: 'unchanged' })
    } finally {
      stepContentSpy.mockRestore()
    }
  })

  it('routes Continue through the registered identity form handler', async () => {
    const hostProps = createCharacterBuilderHostProps()
    const runHandlerSpy = vi.spyOn(builderFormContinueRegistry, 'runBuilderFormContinueHandler')

    renderShell(<CharacterBuilderShell {...hostProps} />)

    await screen.findByRole('button', { name: 'Continue' })
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))

    expect(runHandlerSpy).toHaveBeenCalledWith('identity')
    runHandlerSpy.mockRestore()
  })

  it('clears the step alert and rail error when a failed step becomes valid', async () => {
    const hostProps = createCharacterBuilderHostProps()

    renderShell(<CharacterBuilderShell {...hostProps} />)

    await screen.findByRole('heading', { name: 'Identity' })
    const stepRail = screen.getByRole('navigation', { name: 'Character builder steps' })

    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))

    const nameRequiredMessage = formatFieldMessage(
      characterBuilderValidationMessages.nameRequired(),
    )
    expect(
      screen
        .getAllByRole('alert')
        .some((alert) => alert.textContent?.includes(nameRequiredMessage)),
    ).toBe(true)
    expect(
      within(stepRail).getByRole('button', { name: /Identity, has blocking validation issues/i }),
    ).toBeInTheDocument()

    await userEvent.type(screen.getByRole('textbox', { name: /Character name/i }), 'Verna')

    await waitFor(() => {
      expect(
        screen
          .queryAllByRole('alert')
          .some((alert) => alert.textContent?.includes(nameRequiredMessage)),
      ).toBe(false)
    })
    expect(
      within(stepRail).queryByRole('button', { name: /Identity, has blocking validation issues/i }),
    ).not.toBeInTheDocument()
  })
})
