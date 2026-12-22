import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactElement } from 'react'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import {
  ApiError,
  characterBuilderValidationMessages,
  createEmptyCharacterBuilderDraft,
  formatFieldMessage,
  resolutionChoiceSets,
  resolveCharacterBuild,
  resolveCharacterBuilderDraftKey,
  resolveCharacterBuilderDraftScope,
  startingEquipmentChoiceSetId,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
} from '@rpg/contracts'

import { createStandaloneFinalSubmitFixture } from '@/test/fixtures/character-build-preview'

import { sessionQueryKey } from '@/features/auth'
import {
  makeTestQueryClient,
  renderWithProviders,
  type RenderWithProvidersOptions,
} from '@/test/render'
import { makeAuthMe, makeSessionUser } from '@/test/fixtures/session'

import {
  createCharacterBuilderHostProps,
  createPopulatedStandaloneBuilderContextFixture,
} from '../../../../lib/fixtures/character-builder-fixtures'
import {
  makeClassStored,
  storedFighterClassStored,
} from '@/test/fixtures/factories/additional/class-stored'
import { makeCharacterBuildCatalog } from '@/test/fixtures/factories/additional/character-build-catalog'
import { pickClass, pickSkillProficiency } from '@/test/fixtures/pick'
import {
  createEquipmentStepContextFixture,
  equipmentStepBardClassFixture,
  equipmentStepLeatherArmorFixture,
} from '../../../../lib/equipment/equipment-step.fixtures'
import { EQUIPMENT_STEP_BROWSE_LABEL } from '../../../../lib/equipment/equipment-step.lib'
import {
  createProficienciesStepRogueFixture,
  createProficienciesStepRogueWithSkillSelectionsFixture,
  proficienciesStepAcrobaticsSkill,
  proficienciesStepStealthSkill,
} from '../../../../lib/proficiencies/proficiencies-step.fixtures'
import {
  createSpellsStepContextFixture,
  spellsStepWizardCantrips,
  spellsStepWizardClass,
} from '../../../../lib/spells/spells-step.fixtures'
import {
  getCharacterBuilderStore,
  resetCharacterBuilderStoreCache,
} from '../../../../store/character-builder-store'
import { finalizeBuilderCharacter } from '../../../../lib/builder/character-builder-finalize.lib'
import { resolveBuilderValidationAlertHeading } from '../../../../lib/builder/resolve-builder-validation-alert-heading'
import { BUILDER_SESSION_VALIDATION_ALERT_HEADINGS } from '../../../../session/builder-session.types'
import { CharacterBuilderShell } from '../character-builder-shell'

vi.mock('../../../../lib/builder/character-builder-finalize.lib', () => ({
  finalizeBuilderCharacter: vi.fn(),
}))

const finalizeMock = vi.mocked(finalizeBuilderCharacter)

const TEST_USER_ID = 'u1'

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

function getBuilderStoreForContext(context: CharacterBuildContext, userId = TEST_USER_ID) {
  const scope = resolveCharacterBuilderDraftScope(context, userId)
  expect(scope).not.toBeNull()
  const storageKey = resolveCharacterBuilderDraftKey(scope!, { surface: 'dashboard' })
  return getCharacterBuilderStore(storageKey, scope!)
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
    makeAuthMe(makeSessionUser({ id: options.userId ?? TEST_USER_ID })),
  )

  return renderWithProviders(ui, {
    ...options,
    queryClient,
  })
}

function renderRogueProficienciesShell(
  draftOverrides: Partial<CharacterBuilderDraft> = {},
  hostOverrides: Parameters<typeof createCharacterBuilderHostProps>[1] = {},
) {
  const { context, draft, resolvedChoiceSets } = createProficienciesStepRogueFixture(draftOverrides)
  const seed = { ...draft, currentStepId: 'proficiencies' as const }
  const hostProps = createCharacterBuilderHostProps(context, {
    context,
    seed,
    onSeedApplied: vi.fn(),
    ...hostOverrides,
  })
  const store = getBuilderStoreForContext(context)
  const skillChoiceSetId = resolvedChoiceSets.find(
    (choiceSet) => choiceSet.choiceType === 'skillProficiency',
  )!.id

  return { context, hostProps, store, skillChoiceSetId, seed }
}

function renderWizardSpellsShell(
  draftOverrides: Partial<CharacterBuilderDraft> = {},
  hostOverrides: Parameters<typeof createCharacterBuilderHostProps>[1] = {},
) {
  const context = createSpellsStepContextFixture()
  const draft = {
    ...createEmptyCharacterBuilderDraft(),
    class: { classId: spellsStepWizardClass.id, level: 1 as const },
    ...draftOverrides,
  }
  const resolvedChoiceSets = resolutionChoiceSets(resolveCharacterBuild(draft, context)) ?? []
  const cantripChoiceSetId = resolvedChoiceSets.find(
    (choiceSet) => choiceSet.choiceType === 'cantrip',
  )!.id
  const seed = { ...draft, currentStepId: 'spells' as const }
  const hostProps = createCharacterBuilderHostProps(context, {
    context,
    seed,
    onSeedApplied: vi.fn(),
    ...hostOverrides,
  })
  const store = getBuilderStoreForContext(context)

  return { context, hostProps, store, cantripChoiceSetId, seed }
}

describe('CharacterBuilderShell session integration', () => {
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

  it('commits proficiency selections through the shell into the builder store', async () => {
    const user = userEvent.setup()
    const { hostProps, store, skillChoiceSetId } = renderRogueProficienciesShell()

    renderShell(<CharacterBuilderShell {...hostProps} />)
    await screen.findByRole('heading', { name: 'Proficiencies', level: 2 })

    await user.click(screen.getByRole('button', { name: 'Add skill' }))
    const acrobaticsRow = screen
      .getByText('Acrobatics')
      .closest('[data-picker-item-key]') as HTMLElement
    await user.click(within(acrobaticsRow).getByRole('button', { name: 'Add' }))
    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(store.getState().draft.choiceSelections[skillChoiceSetId]).toEqual([
        proficienciesStepAcrobaticsSkill.id,
      ])
    })

    const skillsSection = screen.getByRole('heading', { name: 'Skills' }).closest('section')!
    expect(within(skillsSection).getByText('1 / 2 chosen')).toBeInTheDocument()
  })

  it('commits proficiency removals through the shell into the builder store', async () => {
    const user = userEvent.setup()
    const seeded = createProficienciesStepRogueWithSkillSelectionsFixture([
      proficienciesStepStealthSkill.id,
    ])
    const { hostProps, store, skillChoiceSetId } = renderRogueProficienciesShell({
      choiceSelections: seeded.draft.choiceSelections,
    })

    renderShell(<CharacterBuilderShell {...hostProps} />)
    await screen.findByRole('button', { name: 'Remove Stealth' })

    await user.click(screen.getByRole('button', { name: 'Remove Stealth' }))

    await waitFor(() => {
      expect(store.getState().draft.choiceSelections[skillChoiceSetId]).toEqual([])
    })
  })

  it('keeps proficiency selections after step navigation and store remount', async () => {
    const user = userEvent.setup()
    const { context, hostProps, store, skillChoiceSetId } = renderRogueProficienciesShell()

    const first = renderShell(<CharacterBuilderShell {...hostProps} />)
    await screen.findByRole('heading', { name: 'Proficiencies', level: 2 })

    await user.click(screen.getByRole('button', { name: 'Add skill' }))
    const acrobaticsRow = screen
      .getByText('Acrobatics')
      .closest('[data-picker-item-key]') as HTMLElement
    await user.click(within(acrobaticsRow).getByRole('button', { name: 'Add' }))
    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(store.getState().draft.choiceSelections[skillChoiceSetId]).toEqual([
        proficienciesStepAcrobaticsSkill.id,
      ])
    })

    const stepRail = screen.getByRole('navigation', { name: 'Character builder steps' })
    await user.click(within(stepRail).getByRole('button', { name: /^Review/ }))
    await screen.findByRole('heading', { name: 'Review' })

    await user.click(within(stepRail).getByRole('button', { name: /^Proficiencies/ }))
    await screen.findByRole('heading', { name: 'Proficiencies', level: 2 })
    expect(screen.getByRole('button', { name: 'Remove Acrobatics' })).toBeInTheDocument()

    first.unmount()

    renderShell(
      <CharacterBuilderShell
        {...createCharacterBuilderHostProps(context, {
          context,
          submit: hostProps.submit,
          onSubmitted: hostProps.onSubmitted,
          onExit: hostProps.onExit,
        })}
      />,
    )

    await screen.findByRole('navigation', { name: 'Character builder steps' })
    await user.click(
      within(screen.getByRole('navigation', { name: 'Character builder steps' })).getByRole(
        'button',
        { name: /^Proficiencies/ },
      ),
    )
    await screen.findByRole('button', { name: 'Remove Acrobatics' })
    expect(store.getState().draft.choiceSelections[skillChoiceSetId]).toEqual([
      proficienciesStepAcrobaticsSkill.id,
    ])
  })

  it('prunes identity rail validation after session reconciliation', async () => {
    const user = userEvent.setup()
    const hostProps = createCharacterBuilderHostProps()

    renderShell(<CharacterBuilderShell {...hostProps} />)
    await screen.findByRole('heading', { name: 'Identity' })

    const stepRail = screen.getByRole('navigation', { name: 'Character builder steps' })
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(
      within(stepRail).getByRole('button', { name: /Identity, has blocking validation issues/i }),
    ).toBeInTheDocument()

    await user.type(screen.getByRole('textbox', { name: /Character name/i }), 'Verna')

    await waitFor(() => {
      expect(
        within(stepRail).queryByRole('button', {
          name: /Identity, has blocking validation issues/i,
        }),
      ).not.toBeInTheDocument()
    })
  })

  it('re-syncs validation panel issues when returning to a step with visible chrome', async () => {
    const user = userEvent.setup()
    const { hostProps } = renderRogueProficienciesShell()

    renderShell(<CharacterBuilderShell {...hostProps} />)
    await screen.findByRole('heading', { name: 'Proficiencies', level: 2 })

    await user.click(screen.getByRole('button', { name: 'Continue' }))
    const skillsSection = screen.getByRole('heading', { name: 'Skills' }).closest('section')!
    expect(within(skillsSection).getByRole('alert')).toBeInTheDocument()

    const stepRail = screen.getByRole('navigation', { name: 'Character builder steps' })
    await user.click(within(stepRail).getByRole('button', { name: /^Review/ }))
    await screen.findByRole('heading', { name: 'Review' })

    await user.click(within(stepRail).getByRole('button', { name: /^Proficiencies/ }))
    const proficienciesSkillsSection = await screen.findByRole('heading', {
      name: 'Skills',
    })
    expect(
      within(proficienciesSkillsSection.closest('section')!).getByRole('alert'),
    ).toBeInTheDocument()
  })

  it('surfaces proficiency validation chrome from the session-owned validation state', async () => {
    const user = userEvent.setup()
    const { hostProps } = renderRogueProficienciesShell()

    renderShell(<CharacterBuilderShell {...hostProps} />)
    await screen.findByRole('heading', { name: 'Proficiencies', level: 2 })

    await user.click(screen.getByRole('button', { name: 'Continue' }))

    const skillsSection = screen.getByRole('heading', { name: 'Skills' }).closest('section')!
    expect(within(skillsSection).getByRole('alert')).toHaveTextContent(
      'Choose at least 2 options for Rogue Skills.',
    )
    const stepRail = screen.getByRole('navigation', { name: 'Character builder steps' })
    expect(
      within(stepRail).getByRole('button', {
        name: /Proficiencies, has blocking validation issues/i,
      }),
    ).toBeInTheDocument()
    expect(
      screen
        .getAllByRole('alert')
        .some((alert) =>
          alert.textContent?.includes(
            formatFieldMessage(characterBuilderValidationMessages.completeRequiredFields()),
          ),
        ),
    ).toBe(true)
  })

  it('keeps step and preview readiness aligned while skill choices remain', async () => {
    const user = userEvent.setup()
    const { hostProps, store, skillChoiceSetId } = renderRogueProficienciesShell()

    renderShell(<CharacterBuilderShell {...hostProps} />)
    await screen.findByRole('heading', { name: 'Proficiencies', level: 2 })

    const skillsSection = screen.getByRole('heading', { name: 'Skills' }).closest('section')!
    expect(within(skillsSection).getByText('0 / 2 chosen')).toBeInTheDocument()

    const preview = screen.getByRole('complementary')
    expect(within(preview).getByText('Builder incomplete')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add skill' }))
    const acrobaticsRow = screen
      .getByText('Acrobatics')
      .closest('[data-picker-item-key]') as HTMLElement
    await user.click(within(acrobaticsRow).getByRole('button', { name: 'Add' }))
    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(store.getState().draft.choiceSelections[skillChoiceSetId]).toEqual([
        proficienciesStepAcrobaticsSkill.id,
      ])
    })

    expect(within(skillsSection).getByText('1 / 2 chosen')).toBeInTheDocument()
    expect(within(preview).getByText('Builder incomplete')).toBeInTheDocument()
  })

  it('commits spell selections through the shell into the builder store', async () => {
    const user = userEvent.setup()
    const arcaneBolt = spellsStepWizardCantrips[0]!
    const { hostProps, store, cantripChoiceSetId } = renderWizardSpellsShell()

    renderShell(<CharacterBuilderShell {...hostProps} />)
    await screen.findByRole('heading', { name: 'Spells', level: 2 })

    await user.click(screen.getByRole('button', { name: 'Add cantrip' }))
    const arcaneBoltRow = screen
      .getByText(arcaneBolt.name)
      .closest('[data-picker-item-key]') as HTMLElement
    await user.click(within(arcaneBoltRow).getByRole('button', { name: 'Add' }))
    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(store.getState().draft.choiceSelections[cantripChoiceSetId]).toEqual([arcaneBolt.id])
    })

    expect(screen.getByRole('button', { name: `Remove ${arcaneBolt.name}` })).toBeInTheDocument()
  })

  it('commits spell removals through the shell into the builder store', async () => {
    const user = userEvent.setup()
    const arcaneBolt = spellsStepWizardCantrips[0]!
    const { cantripChoiceSetId: seededCantripChoiceSetId } = renderWizardSpellsShell()
    const { hostProps, store, cantripChoiceSetId } = renderWizardSpellsShell({
      choiceSelections: {
        [seededCantripChoiceSetId]: [arcaneBolt.id],
      },
    })

    renderShell(<CharacterBuilderShell {...hostProps} />)
    await screen.findByRole('button', { name: `Remove ${arcaneBolt.name}` })

    await user.click(screen.getByRole('button', { name: `Remove ${arcaneBolt.name}` }))

    await waitFor(() => {
      expect(store.getState().draft.choiceSelections[cantripChoiceSetId]).toEqual([])
    })
  })

  it('commits equipment gold purchases and removals through the shell into the store', async () => {
    const user = userEvent.setup()
    const context = createEquipmentStepContextFixture()
    const seed = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepBardClassFixture.id, level: 1 as const },
      currentStepId: 'equipment' as const,
    }
    const hostProps = createCharacterBuilderHostProps(context, {
      context,
      seed,
      onSeedApplied: vi.fn(),
    })
    const store = getBuilderStoreForContext(context)
    const startingChoiceSetId = startingEquipmentChoiceSetId(equipmentStepBardClassFixture.id)

    renderShell(<CharacterBuilderShell {...hostProps} />)
    await screen.findByRole('heading', { name: 'Equipment', level: 2 })

    await user.click(screen.getByRole('radio', { name: /^Starting Gold/ }))

    await waitFor(() => {
      expect(store.getState().draft.equipment?.mode).toBe('gold')
      expect(store.getState().draft.choiceSelections[startingChoiceSetId]).toEqual([
        'starting-gold',
      ])
    })

    await user.click(screen.getByRole('button', { name: EQUIPMENT_STEP_BROWSE_LABEL }))
    const leatherRow = screen
      .getAllByRole('listitem')
      .find((row) => within(row).queryByText(equipmentStepLeatherArmorFixture.name))!
    await user.click(within(leatherRow).getByRole('button', { name: 'Add' }))

    await waitFor(() => {
      expect(store.getState().draft.equipment?.purchases).toEqual([
        expect.objectContaining({
          equipmentId: equipmentStepLeatherArmorFixture.id,
          quantity: 1,
        }),
      ])
    })

    await user.keyboard('{Escape}')

    await user.click(
      screen.getByRole('button', {
        name: `Remove ${equipmentStepLeatherArmorFixture.name}`,
      }),
    )

    await waitFor(() => {
      expect(store.getState().draft.equipment?.purchases).toEqual([])
    })
  })

  it('warns with human labels when changing class from Fighter with Athletics to Wizard', async () => {
    const user = userEvent.setup()
    const athletics = pickSkillProficiency('athletics')
    const wizardClass = makeClassStored({ ...pickClass('wizard'), primaryAbilities: ['int'] })
    const catalog = makeCharacterBuildCatalog({
      classes: [storedFighterClassStored, wizardClass],
      skillProficiencies: [athletics],
    })
    const context = createPopulatedStandaloneBuilderContextFixture({ catalog })
    const fighterId = storedFighterClassStored.id
    const skillChoiceSetId = `class:${fighterId}:class-skills`
    const seed = {
      ...createEmptyCharacterBuilderDraft(),
      identity: { name: 'Brakka', alignment: 'ng' as const, gender: 'female' as const },
      species: { speciesId: catalog.species[0]!.id },
      class: { classId: fighterId, level: 1 as const },
      abilities: {
        method: 'standard-array' as const,
        scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
      },
      choiceSelections: {
        [skillChoiceSetId]: [athletics.id],
      },
      currentStepId: 'class' as const,
    }
    const hostProps = createCharacterBuilderHostProps(context, {
      context,
      seed,
      onSeedApplied: vi.fn(),
    })
    const store = getBuilderStoreForContext(context)

    renderShell(<CharacterBuilderShell {...hostProps} />)
    await screen.findByRole('heading', { name: 'Class', level: 2 })

    await user.click(screen.getByRole('button', { name: 'Change class' }))
    await user.click(screen.getByRole('radio', { name: /Wizard/i }))
    await user.click(screen.getByRole('button', { name: 'Use class' }))

    expect(await screen.findByText('Change class to Wizard?')).toBeInTheDocument()
    expect(screen.getByText('Athletics (Fighter class)')).toBeInTheDocument()
    expect(screen.queryByText(skillChoiceSetId)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Keep Fighter' }))
    await waitFor(() => {
      expect(screen.queryByText('Change class to Wizard?')).not.toBeInTheDocument()
    })
    expect(store.getState().draft.class.classId).toBe(fighterId)

    await user.click(screen.getByRole('button', { name: 'Change class' }))
    await user.click(screen.getByRole('radio', { name: /Wizard/i }))
    await user.click(screen.getByRole('button', { name: 'Use class' }))
    await screen.findByText('Change class to Wizard?')
    await user.click(screen.getByRole('button', { name: 'Change class' }))

    await waitFor(() => {
      expect(store.getState().draft.class.classId).toBe(wizardClass.id)
    })
  })

  it('does not use a host-level onDraftChange shortcut for step edits', () => {
    const hostProps = createCharacterBuilderHostProps(
      createPopulatedStandaloneBuilderContextFixture(),
    )
    expect(hostProps).not.toHaveProperty('onDraftChange')
    expect('onDraftChange' in hostProps).toBe(false)
  })

  describe('create validation ownership', () => {
    beforeEach(() => {
      finalizeMock.mockReset()
    })

    it('surfaces create-failure validation chrome after a rejected finalize at Review', async () => {
      const user = userEvent.setup()
      const { context, draft } = createStandaloneFinalSubmitFixture()
      const createFailureHeading = resolveBuilderValidationAlertHeading(
        context,
        BUILDER_SESSION_VALIDATION_ALERT_HEADINGS.createFailure,
      )
      const apiIssueMessage = 'Spell access is required.'
      finalizeMock.mockRejectedValue(
        new ApiError(400, 'bad_request', 'Validation failed', {
          issues: [
            {
              path: 'spells.0.access',
              message: apiIssueMessage,
              code: 'invalid_type',
            },
          ],
        }),
      )

      const hostProps = createCharacterBuilderHostProps(context, {
        context,
        seed: { ...draft, currentStepId: 'review' },
        onSeedApplied: vi.fn(),
      })

      renderShell(<CharacterBuilderShell {...hostProps} />)
      await screen.findByRole('heading', { name: 'Review' })

      await user.click(screen.getByRole('button', { name: 'Create character' }))

      await waitFor(() => {
        expect(finalizeMock).toHaveBeenCalledTimes(1)
      })

      await waitFor(() => {
        const alerts = screen.getAllByRole('alert')
        expect(alerts.some((alert) => alert.textContent?.includes(createFailureHeading))).toBe(true)
        expect(alerts.some((alert) => alert.textContent?.includes(apiIssueMessage))).toBe(true)
      })
    })

    it('clears session validation chrome after a successful create', async () => {
      const user = userEvent.setup()
      const { context, draft } = createStandaloneFinalSubmitFixture()
      const createFailureHeading = resolveBuilderValidationAlertHeading(
        context,
        BUILDER_SESSION_VALIDATION_ALERT_HEADINGS.createFailure,
      )
      const apiIssueMessage = 'Spell access is required.'
      finalizeMock
        .mockRejectedValueOnce(
          new ApiError(400, 'bad_request', 'Validation failed', {
            issues: [
              {
                path: 'spells.0.access',
                message: apiIssueMessage,
                code: 'invalid_type',
              },
            ],
          }),
        )
        .mockResolvedValueOnce({ kind: 'standalone_pc', id: 'char-created' })

      const onSubmitted = vi.fn()
      const hostProps = createCharacterBuilderHostProps(context, {
        context,
        seed: { ...draft, currentStepId: 'review' },
        onSeedApplied: vi.fn(),
        onSubmitted,
      })

      renderShell(<CharacterBuilderShell {...hostProps} />)
      await screen.findByRole('heading', { name: 'Review' })

      await user.click(screen.getByRole('button', { name: 'Create character' }))

      await waitFor(() => {
        expect(
          screen
            .getAllByRole('alert')
            .some((alert) => alert.textContent?.includes(createFailureHeading)),
        ).toBe(true)
      })

      await user.click(screen.getByRole('button', { name: 'Create character' }))

      await waitFor(() => {
        expect(onSubmitted).toHaveBeenCalledWith('char-created')
      })

      expect(
        screen
          .queryAllByRole('alert')
          .some((alert) => alert.textContent?.includes(createFailureHeading)),
      ).toBe(false)
    })
  })
})
