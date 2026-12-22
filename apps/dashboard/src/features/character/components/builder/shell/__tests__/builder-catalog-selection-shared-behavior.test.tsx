import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import {
  characterBuilderStepSelectionMessages,
  characterBuilderValidationMessages,
  createEmptyCharacterBuilderDraft,
  formatFieldMessage,
  getSpeciesHeritageKindLabel,
  heritageChoiceKey,
  resolutionChoiceSets,
  resolveCharacterBuild,
  resolveCharacterBuilderDraftKey,
  resolveCharacterBuilderDraftScope,
  type CharacterBuildCatalog,
  type CharacterBuilderDraft,
} from '@rpg/contracts'
import { getDrowHeritageSpellCatalog } from '@/features/content'

import { makeAuthMe, makeSessionUser } from '@/test/fixtures/session'
import { makeTestQueryClient, renderWithProviders } from '@/test/render'
import { sessionQueryKey } from '@/features/auth'
import {
  pickClass,
  pickFeat,
  pickSkillProficiency,
  pickSpecies,
  pickSubclassesForClass,
} from '@/test/fixtures/pick'
import { makeCharacterBuildCatalog } from '@/test/fixtures/factories/additional/character-build-catalog'
import { storedFighterClassStored } from '@/test/fixtures/factories/additional/class-stored'

import {
  createCharacterBuilderHostProps,
  createPopulatedStandaloneBuilderContextFixture,
} from '../../../../lib/fixtures/character-builder-fixtures'
import {
  getCharacterBuilderStore,
  resetCharacterBuilderStoreCache,
} from '../../../../store/character-builder-store'
import { CharacterBuilderShell } from '../character-builder-shell'

const STALE = formatFieldMessage(characterBuilderStepSelectionMessages.staleOptionsChanged())
const TEST_USER_ID = 'u1'

function previewPanel() {
  return screen.getByRole('complementary')
}

function seedForAdjacentContinue(
  route: 'class' | 'species',
  overrides: Partial<CharacterBuilderDraft> = {},
): CharacterBuilderDraft {
  const dwarf = pickSpecies('dwarf')
  return {
    ...createEmptyCharacterBuilderDraft(),
    identity: { name: 'Brakka', alignment: 'ng' as const, gender: 'female' as const },
    species: { speciesId: dwarf.id },
    abilities: {
      method: 'standard-array' as const,
      scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
    },
    currentStepId: route,
    ...overrides,
  }
}

function elfWithHighElfLanguageHeritage() {
  const elf = pickSpecies('elf')
  return {
    ...elf,
    heritage: {
      ...elf.heritage!,
      options: elf.heritage!.options.map((option) =>
        option.id === 'high-elf'
          ? {
              ...option,
              grantGroups: [
                ...(option.grantGroups ?? []),
                {
                  grants: [
                    {
                      id: 'bonus-language',
                      kind: 'languageChoice' as const,
                      choose: 1,
                      from: ['elvish', 'dwarvish'],
                    },
                  ],
                },
              ],
            }
          : option,
      ),
    },
  }
}

function subclassFeatChoiceSetId(
  draft: CharacterBuilderDraft,
  context: ReturnType<typeof createPopulatedStandaloneBuilderContextFixture>,
) {
  const resolution = resolveCharacterBuild(draft, context)
  const sets = resolutionChoiceSets(resolution) ?? []
  const match = sets.find(
    (choiceSet) =>
      choiceSet.provenance?.ownerKind === 'subclass' && choiceSet.choiceType === 'feat',
  )
  if (!match) throw new Error('Expected a subclass feat ChoiceSet')
  return match.id
}

function heritageLanguageChoiceSetId(
  draft: CharacterBuilderDraft,
  context: ReturnType<typeof createPopulatedStandaloneBuilderContextFixture>,
) {
  const resolution = resolveCharacterBuild(draft, context)
  const sets = resolutionChoiceSets(resolution) ?? []
  const match = sets.find(
    (choiceSet) =>
      choiceSet.provenance?.ownerKind === 'heritage' && choiceSet.choiceType === 'language',
  )
  if (!match) throw new Error('Expected a heritage language ChoiceSet')
  return match.id
}

function fighterSubclassesWithAlt() {
  const base = pickSubclassesForClass('fighter')
  const champion = base.find((entry) => entry.slug === 'champion') ?? base[0]!
  const battleMaster = {
    ...champion,
    id: `${champion.id.split(':')[0]}:battle-master`,
    slug: 'battle-master',
    name: 'Battle Master',
  }
  return [...base, battleMaster]
}

function defaultCatalog(): CharacterBuildCatalog {
  const elf = pickSpecies('elf')
  const dwarf = pickSpecies('dwarf')
  const wizard = pickClass('wizard')
  return makeCharacterBuildCatalog({
    classes: [storedFighterClassStored, wizard],
    species: [elf, dwarf],
    subclasses: fighterSubclassesWithAlt(),
    spells: getDrowHeritageSpellCatalog(),
  })
}

function renderBuilderShell(
  seed: ReturnType<typeof createEmptyCharacterBuilderDraft>,
  route: 'class' | 'species',
  options: { catalog?: CharacterBuildCatalog; onCatalogRefetch?: () => void } = {},
) {
  resetCharacterBuilderStoreCache()
  const catalog = options.catalog ?? defaultCatalog()
  const context = createPopulatedStandaloneBuilderContextFixture({ catalog })
  const hostProps = createCharacterBuilderHostProps(context, {
    context,
    seed,
    onSeedApplied: vi.fn(),
  })
  const queryClient = makeTestQueryClient()
  queryClient.setQueryData(sessionQueryKey, makeAuthMe(makeSessionUser({ id: TEST_USER_ID })))

  renderWithProviders(
    <CharacterBuilderShell {...hostProps} onCatalogRefetch={options.onCatalogRefetch} />,
    { queryClient },
  )
  return { context, catalog }
}

function storeFor(context: ReturnType<typeof createPopulatedStandaloneBuilderContextFixture>) {
  const scope = resolveCharacterBuilderDraftScope(context, TEST_USER_ID)
  return getCharacterBuilderStore(
    resolveCharacterBuilderDraftKey(scope!, { surface: 'dashboard' }),
    scope!,
  )
}

describe.each([
  {
    route: 'class' as const,
    stepLabel: 'Class',
    parentSelect: 'Select Fighter',
    parentDetails: 'Details for Fighter',
    parentChange: /^Change class/,
    parentSheetSelect: 'Select class',
    cancelComparison: 'Cancel',
    childHeading: 'Subclass (optional)',
    childSelectPattern: /^Select /,
    railReturnLabel: /Class/i,
    alternateParentSelect: 'Select Wizard',
    keepCommittedParent: 'Keep Fighter',
    committedParentName: 'Fighter',
    previewLevelClass: 'Level 3 Fighter (Champion)',
    implicitLossLine: 'Champion',
  },
  {
    route: 'species' as const,
    stepLabel: 'Species',
    parentSelect: 'Select Elf',
    parentDetails: 'Details for Elf',
    parentChange: /^Change species/,
    parentSheetSelect: 'Select species',
    cancelComparison: 'Cancel',
    childHeading: 'Elven Lineage (optional)',
    childSelectPattern: /^Select /,
    railReturnLabel: /Species/i,
    alternateParentSelect: 'Select Dwarf',
    keepCommittedParent: 'Keep Elf',
    committedParentName: 'Elf',
    previewHeritageGroupLabel: 'Elven Lineage',
    previewHeritageOptionName: 'High Elf',
    implicitLossLine: 'High Elf',
  },
])('builder catalog selection shared behavior ($route)', (fixture) => {
  beforeEach(() => {
    vi.stubGlobal(
      'sessionStorage',
      (() => {
        const storage = new Map<string, string>()
        return {
          getItem: (key: string) => storage.get(key) ?? null,
          setItem: (key: string, value: string) => storage.set(key, value),
          removeItem: (key: string) => storage.delete(key),
          clear: () => storage.clear(),
        }
      })(),
    )
  })

  it('details inspect without writes and direct select commits once', async () => {
    const user = userEvent.setup()
    const seed = {
      ...createEmptyCharacterBuilderDraft(),
      currentStepId: fixture.route,
    }
    const { context } = renderBuilderShell(seed, fixture.route)
    await screen.findByRole('heading', { name: fixture.stepLabel, level: 2 })

    const store = storeFor(context)

    await user.click(screen.getByRole('button', { name: fixture.parentDetails }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    if (fixture.route === 'class') {
      expect(store.getState().draft.class.classId).toBeUndefined()
    } else {
      expect(store.getState().draft.species.speciesId).toBeUndefined()
    }

    await user.click(screen.getByRole('button', { name: fixture.parentSelect }))
    await waitFor(() => {
      if (fixture.route === 'class') {
        expect(store.getState().draft.class.classId).toBe(storedFighterClassStored.id)
      } else {
        expect(store.getState().draft.species.speciesId).toBeTruthy()
      }
    })
  })

  it('comparison cancel preserves the committed parent', async () => {
    const user = userEvent.setup()
    const fighterId = storedFighterClassStored.id
    const elf = pickSpecies('elf')
    const seed = {
      ...createEmptyCharacterBuilderDraft(),
      currentStepId: fixture.route,
      ...(fixture.route === 'class'
        ? { class: { classId: fighterId, level: 1 as const } }
        : { species: { speciesId: elf.id } }),
    }

    const { context } = renderBuilderShell(seed, fixture.route)
    await screen.findByRole('heading', { name: fixture.stepLabel, level: 2 })

    const store = storeFor(context)

    const stepPanel = screen.getByRole('region', { name: fixture.stepLabel })
    await user.click(within(stepPanel).getByRole('button', { name: fixture.parentChange }))
    await user.click(within(stepPanel).getByRole('button', { name: fixture.cancelComparison }))

    if (fixture.route === 'class') {
      expect(store.getState().draft.class.classId).toBe(fighterId)
    } else {
      expect(store.getState().draft.species.speciesId).toBe(elf.id)
    }
  })

  it('select from the details sheet commits once and closes the sheet', async () => {
    const user = userEvent.setup()
    const seed = {
      ...createEmptyCharacterBuilderDraft(),
      currentStepId: fixture.route,
    }
    const { context } = renderBuilderShell(seed, fixture.route)
    await screen.findByRole('heading', { name: fixture.stepLabel, level: 2 })
    const store = storeFor(context)

    await user.click(screen.getByRole('button', { name: fixture.parentDetails }))
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: fixture.parentSheetSelect }),
    )

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    if (fixture.route === 'class') {
      expect(store.getState().draft.class.classId).toBe(storedFighterClassStored.id)
    } else {
      expect(store.getState().draft.species.speciesId).toBeTruthy()
    }
  })

  it('rail jump after select keeps the committed summary without pending actions', async () => {
    const user = userEvent.setup()
    const seed = {
      ...createEmptyCharacterBuilderDraft(),
      currentStepId: fixture.route,
    }
    renderBuilderShell(seed, fixture.route)
    await screen.findByRole('heading', { name: fixture.stepLabel, level: 2 })

    await user.click(screen.getByRole('button', { name: fixture.parentSelect }))
    const stepRail = screen.getByRole('navigation', { name: 'Character builder steps' })
    await user.click(within(stepRail).getByRole('button', { name: /Abilities/i }))
    await screen.findByRole('heading', { name: 'Abilities', level: 2 })
    await user.click(within(stepRail).getByRole('button', { name: fixture.railReturnLabel }))

    await screen.findByRole('heading', { name: fixture.stepLabel, level: 2 })
    expect(screen.queryByRole('button', { name: /Use class/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Use species/i })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: fixture.parentChange })).toBeInTheDocument()
  })

  it('shows many child options with short Select actions after parent commit', async () => {
    const fighterId = storedFighterClassStored.id
    const elf = pickSpecies('elf')
    const seed = {
      ...createEmptyCharacterBuilderDraft(),
      currentStepId: fixture.route,
      ...(fixture.route === 'class'
        ? { class: { classId: fighterId, level: 3 as const } }
        : { species: { speciesId: elf.id } }),
    }
    renderBuilderShell(seed, fixture.route)
    await screen.findByRole('heading', { name: fixture.stepLabel, level: 2 })

    expect(screen.getByText(fixture.childHeading)).toBeInTheDocument()
    const childSection = screen.getByText(fixture.childHeading).closest('section')!
    expect(
      within(childSection).getAllByRole('button', { name: fixture.childSelectPattern }).length,
    ).toBeGreaterThan(1)
  })

  it('compare then rail jump preserves the committed parent', async () => {
    const user = userEvent.setup()
    const fighterId = storedFighterClassStored.id
    const elf = pickSpecies('elf')
    const seed = {
      ...createEmptyCharacterBuilderDraft(),
      currentStepId: fixture.route,
      ...(fixture.route === 'class'
        ? { class: { classId: fighterId, level: 1 as const } }
        : { species: { speciesId: elf.id } }),
    }
    const { context } = renderBuilderShell(seed, fixture.route)
    await screen.findByRole('heading', { name: fixture.stepLabel, level: 2 })
    const store = storeFor(context)

    const stepPanel = screen.getByRole('region', { name: fixture.stepLabel })
    await user.click(within(stepPanel).getByRole('button', { name: fixture.parentChange }))
    const stepRail = screen.getByRole('navigation', { name: 'Character builder steps' })
    await user.click(within(stepRail).getByRole('button', { name: /Abilities/i }))
    await screen.findByRole('heading', { name: 'Abilities', level: 2 })
    await user.click(within(stepRail).getByRole('button', { name: fixture.railReturnLabel }))

    await screen.findByRole('heading', { name: fixture.stepLabel, level: 2 })
    if (fixture.route === 'class') {
      expect(store.getState().draft.class.classId).toBe(fighterId)
    } else {
      expect(store.getState().draft.species.speciesId).toBe(elf.id)
    }
  })

  it('does not force a child pick when no optional choices exist', async () => {
    if (fixture.route === 'species') {
      const dwarf = pickSpecies('dwarf')
      const catalog = makeCharacterBuildCatalog({ ...defaultCatalog(), species: [dwarf] })
      const seed = {
        ...createEmptyCharacterBuilderDraft(),
        currentStepId: 'species' as const,
        species: { speciesId: dwarf.id },
      }
      renderBuilderShell(seed, 'species', { catalog })
      await screen.findByRole('heading', { name: 'Species', level: 2 })
      expect(screen.queryByText(fixture.childHeading)).not.toBeInTheDocument()
      return
    }

    const fighterId = storedFighterClassStored.id
    const seed = {
      ...createEmptyCharacterBuilderDraft(),
      currentStepId: 'class' as const,
      class: { classId: fighterId, level: 1 as const },
    }
    renderBuilderShell(seed, 'class')
    await screen.findByRole('heading', { name: 'Class', level: 2 })
    expect(screen.getByText('Available at level 3')).toBeInTheDocument()
    const childSection = screen.getByText(fixture.childHeading).closest('section')!
    expect(within(childSection).queryAllByRole('button', { name: /^Select / })).toHaveLength(0)
  })

  it('clears or replaces a child without a confirmation dialog', async () => {
    const user = userEvent.setup()
    const fighterId = storedFighterClassStored.id
    const elf = pickSpecies('elf')
    const subclasses = pickSubclassesForClass('fighter')
    const champion = subclasses[0]!
    const seed = {
      ...createEmptyCharacterBuilderDraft(),
      currentStepId: fixture.route,
      ...(fixture.route === 'class'
        ? {
            class: { classId: fighterId, level: 3 as const, subclassId: champion.id },
          }
        : {
            species: { speciesId: elf.id, heritageId: 'high-elf' },
            choiceSelections: { [heritageChoiceKey(elf.id)]: ['high-elf'] },
          }),
    }
    const { context } = renderBuilderShell(seed, fixture.route)
    await screen.findByRole('heading', { name: fixture.stepLabel, level: 2 })
    const store = storeFor(context)

    if (fixture.route === 'class') {
      const battleMaster =
        fighterSubclassesWithAlt().find((entry) => entry.slug === 'battle-master') ??
        fighterSubclassesWithAlt()[1]!
      await user.click(
        screen.getByRole('button', { name: new RegExp(`Change subclass for ${champion.name}`) }),
      )
      await user.click(screen.getByRole('button', { name: `Select ${battleMaster.name}` }))
      await waitFor(() => expect(store.getState().draft.class.subclassId).toBe(battleMaster.id))
    } else {
      await user.click(screen.getByRole('button', { name: /More actions for High Elf/i }))
      await user.click(screen.getByRole('menuitem', { name: 'Remove lineage' }))
      await waitFor(() => expect(store.getState().draft.species.heritageId).toBeUndefined())
    }
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('compare then Back and Continue preserves the committed parent and child', async () => {
    const user = userEvent.setup()
    const fighterId = storedFighterClassStored.id
    const elf = pickSpecies('elf')
    const subclasses = pickSubclassesForClass('fighter')
    const champion = subclasses.find((entry) => entry.slug === 'champion') ?? subclasses[0]!
    const seed = seedForAdjacentContinue(fixture.route, {
      ...(fixture.route === 'class'
        ? { class: { classId: fighterId, level: 3 as const, subclassId: champion.id } }
        : {
            species: { speciesId: elf.id, heritageId: 'high-elf' },
            choiceSelections: { [heritageChoiceKey(elf.id)]: ['high-elf'] },
          }),
    })
    const { context } = renderBuilderShell(seed, fixture.route)
    await screen.findByRole('heading', { name: fixture.stepLabel, level: 2 })
    const store = storeFor(context)
    const stepPanel = screen.getByRole('region', { name: fixture.stepLabel })

    await user.click(within(stepPanel).getByRole('button', { name: fixture.parentChange }))
    await user.click(within(stepPanel).getByRole('button', { name: fixture.alternateParentSelect }))
    await screen.findByText(
      fixture.route === 'class' ? 'Change class to Wizard?' : 'Change species to Dwarf?',
    )
    if (fixture.route === 'class') {
      expect(store.getState().draft.class.classId).toBe(fighterId)
    } else {
      expect(store.getState().draft.species.speciesId).toBe(elf.id)
    }
    await user.click(screen.getByRole('button', { name: fixture.keepCommittedParent }))

    await user.click(screen.getByRole('button', { name: 'Back' }))
    await screen.findByRole('heading', {
      name: fixture.route === 'class' ? 'Species' : 'Identity',
      level: 2,
    })

    const stepRail = screen.getByRole('navigation', { name: 'Character builder steps' })
    await user.click(within(stepRail).getByRole('button', { name: fixture.railReturnLabel }))
    await screen.findByRole('heading', { name: fixture.stepLabel, level: 2 })

    if (fixture.route === 'class') {
      expect(store.getState().draft.class.classId).toBe(fighterId)
      expect(store.getState().draft.class.subclassId).toBe(champion.id)
    } else {
      expect(store.getState().draft.species.speciesId).toBe(elf.id)
      expect(store.getState().draft.species.heritageId).toBe('high-elf')
    }

    const continuePanel = screen.getByRole('region', { name: fixture.stepLabel })
    await user.click(within(continuePanel).getByRole('button', { name: fixture.parentChange }))
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    await screen.findByRole('heading', {
      name: fixture.route === 'class' ? 'Abilities' : 'Class',
      level: 2,
    })

    if (fixture.route === 'class') {
      expect(store.getState().draft.class.classId).toBe(fighterId)
      expect(store.getState().draft.class.subclassId).toBe(champion.id)
    } else {
      expect(store.getState().draft.species.speciesId).toBe(elf.id)
      expect(store.getState().draft.species.heritageId).toBe('high-elf')
    }
  })

  it('warns before removing a child with dependent input, then cancel or confirm', async () => {
    const user = userEvent.setup()
    const fighterId = storedFighterClassStored.id
    const champion = pickSubclassesForClass('fighter').find((entry) => entry.slug === 'champion')!
    const defense = pickFeat('defense')
    const elfLanguage = elfWithHighElfLanguageHeritage()
    if (fixture.route === 'class') {
      const catalog = makeCharacterBuildCatalog({
        ...defaultCatalog(),
        subclasses: [champion],
        feats: [defense],
      })
      const context = createPopulatedStandaloneBuilderContextFixture({ catalog })
      const seedBase = seedForAdjacentContinue('class', {
        class: { classId: fighterId, level: 7 as const, subclassId: champion.id },
      })
      const styleChoiceSetId = subclassFeatChoiceSetId(seedBase, context)
      const seed = {
        ...seedBase,
        choiceSelections: { [styleChoiceSetId]: [defense.id] },
      }
      renderBuilderShell(seed, 'class', { catalog })
      await screen.findByRole('heading', { name: 'Class', level: 2 })
      const store = storeFor(context)

      await user.click(screen.getByRole('button', { name: 'Remove Champion' }))
      await screen.findByText('Remove Champion?')
      const removeDialog = screen.getByRole('dialog')
      expect(within(removeDialog).getByText('Feats')).toBeInTheDocument()
      expect(within(removeDialog).getAllByRole('listitem').length).toBe(1)

      await user.click(within(removeDialog).getByRole('button', { name: 'Cancel' }))
      await waitFor(() => expect(screen.queryByText('Remove Champion?')).not.toBeInTheDocument())
      expect(store.getState().draft.class.subclassId).toBe(champion.id)
      expect(store.getState().draft.choiceSelections[styleChoiceSetId]).toEqual([defense.id])

      await user.click(screen.getByRole('button', { name: 'Remove Champion' }))
      await user.click(screen.getByRole('button', { name: 'Remove subclass' }))
      await waitFor(() => expect(store.getState().draft.class.subclassId).toBeUndefined())
      expect(store.getState().draft.choiceSelections[styleChoiceSetId]).toBeUndefined()
      return
    }

    const catalog = makeCharacterBuildCatalog({
      ...defaultCatalog(),
      species: [elfLanguage, pickSpecies('dwarf')],
      spells: getDrowHeritageSpellCatalog(),
    })
    const context = createPopulatedStandaloneBuilderContextFixture({ catalog })
    const seedBase = seedForAdjacentContinue('species', {
      species: { speciesId: elfLanguage.id, heritageId: 'high-elf' },
      choiceSelections: { [heritageChoiceKey(elfLanguage.id)]: ['high-elf'] },
    })
    const languageChoiceSetId = heritageLanguageChoiceSetId(seedBase, context)
    const seed = {
      ...seedBase,
      choiceSelections: {
        ...seedBase.choiceSelections,
        [languageChoiceSetId]: ['elvish'],
      },
    }
    renderBuilderShell(seed, 'species', { catalog })
    await screen.findByRole('heading', { name: 'Species', level: 2 })
    const store = storeFor(context)

    await user.click(screen.getByRole('button', { name: /More actions for High Elf/i }))
    await user.click(screen.getByRole('menuitem', { name: 'Remove lineage' }))
    await screen.findByText('Remove High Elf?')
    const removeDialog = screen.getByRole('dialog')
    expect(within(removeDialog).getByText(/Elvish/i)).toBeInTheDocument()

    await user.click(within(removeDialog).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByText('Remove High Elf?')).not.toBeInTheDocument())
    expect(store.getState().draft.species.heritageId).toBe('high-elf')
    expect(store.getState().draft.choiceSelections[languageChoiceSetId]).toEqual(['elvish'])

    await user.click(screen.getByRole('button', { name: /More actions for High Elf/i }))
    await user.click(screen.getByRole('menuitem', { name: 'Remove lineage' }))
    await user.click(screen.getByRole('button', { name: 'Remove lineage' }))
    await waitFor(() => expect(store.getState().draft.species.heritageId).toBeUndefined())
    expect(store.getState().draft.choiceSelections[languageChoiceSetId]).toBeUndefined()
    expect(
      store.getState().draft.choiceSelections[heritageChoiceKey(elfLanguage.id)],
    ).toBeUndefined()
  })

  it('confirms implicit child loss when changing parent, and cancel restores preview', async () => {
    const user = userEvent.setup()
    const fighterId = storedFighterClassStored.id
    const wizard = pickClass('wizard')
    const elf = pickSpecies('elf')
    const subclasses = pickSubclassesForClass('fighter')
    const champion = subclasses.find((entry) => entry.slug === 'champion') ?? subclasses[0]!
    const seed = seedForAdjacentContinue(fixture.route, {
      ...(fixture.route === 'class'
        ? { class: { classId: fighterId, level: 3 as const, subclassId: champion.id } }
        : {
            species: { speciesId: elf.id, heritageId: 'high-elf' },
            choiceSelections: { [heritageChoiceKey(elf.id)]: ['high-elf'] },
          }),
    })
    const catalog =
      fixture.route === 'class'
        ? makeCharacterBuildCatalog({
            ...defaultCatalog(),
            classes: [storedFighterClassStored, wizard],
          })
        : defaultCatalog()
    const { context } = renderBuilderShell(seed, fixture.route, { catalog })
    await screen.findByRole('heading', { name: fixture.stepLabel, level: 2 })
    const store = storeFor(context)
    const preview = previewPanel()

    if (fixture.route === 'class') {
      expect(within(preview).getByText(fixture.previewLevelClass)).toBeInTheDocument()
    } else {
      expect(within(preview).getByText(fixture.committedParentName)).toBeInTheDocument()
      expect(within(preview).getByText(fixture.previewHeritageGroupLabel!)).toBeInTheDocument()
      expect(within(preview).getByText(fixture.previewHeritageOptionName!)).toBeInTheDocument()
    }
    expect(screen.getByRole('button', { name: fixture.parentChange })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: fixture.parentChange }))
    await user.click(screen.getByRole('button', { name: fixture.alternateParentSelect }))
    const dialogHeadline =
      fixture.route === 'class' ? 'Change class to Wizard?' : 'Change species to Dwarf?'
    await screen.findByText(dialogHeadline)
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText(fixture.implicitLossLine)).toBeInTheDocument()
    expect(screen.queryByText(champion.id)).not.toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: fixture.keepCommittedParent }))
    await waitFor(() => expect(screen.queryByText(dialogHeadline)).not.toBeInTheDocument())

    if (fixture.route === 'class') {
      expect(store.getState().draft.class.classId).toBe(fighterId)
      expect(within(preview).getByText(fixture.previewLevelClass)).toBeInTheDocument()
    } else {
      expect(store.getState().draft.species.speciesId).toBe(elf.id)
      expect(within(preview).getByText(fixture.committedParentName)).toBeInTheDocument()
      expect(within(preview).getByText(fixture.previewHeritageGroupLabel!)).toBeInTheDocument()
      expect(within(preview).getByText(fixture.previewHeritageOptionName!)).toBeInTheDocument()
    }
  })

  it('uses the single-child layout when only one child option exists', async () => {
    const fighterId = storedFighterClassStored.id
    const champion = pickSubclassesForClass('fighter').find((entry) => entry.slug === 'champion')!

    if (fixture.route === 'class') {
      const catalog = makeCharacterBuildCatalog({
        ...defaultCatalog(),
        subclasses: [champion],
      })
      const seed = seedForAdjacentContinue('class', {
        class: { classId: fighterId, level: 3 as const, subclassId: champion.id },
      })
      renderBuilderShell(seed, 'class', { catalog })
      await screen.findByRole('heading', { name: 'Class', level: 2 })
      expect(screen.getByRole('button', { name: 'Remove Champion' })).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: /More actions for Champion/i }),
      ).not.toBeInTheDocument()
      return
    }

    const elf = pickSpecies('elf')
    const woodOnly = {
      ...elf,
      heritage: {
        ...elf.heritage!,
        options: elf.heritage!.options.filter((option) => option.id === 'wood-elf'),
      },
    }
    const catalog = makeCharacterBuildCatalog({
      ...defaultCatalog(),
      species: [woodOnly, pickSpecies('dwarf')],
      spells: getDrowHeritageSpellCatalog(),
    })
    const seed = seedForAdjacentContinue('species', {
      species: { speciesId: woodOnly.id, heritageId: 'wood-elf' },
      choiceSelections: { [heritageChoiceKey(woodOnly.id)]: ['wood-elf'] },
    })
    renderBuilderShell(seed, 'species', { catalog })
    await screen.findByRole('heading', { name: 'Species', level: 2 })
    expect(screen.getByRole('button', { name: 'Remove Wood Elf' })).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /More actions for Wood Elf/i }),
    ).not.toBeInTheDocument()
  })

  it('confirms a same-count heritage swap when dependent picks would be lost', async () => {
    if (fixture.route === 'class') return

    const user = userEvent.setup()
    const elfLanguage = elfWithHighElfLanguageHeritage()
    const catalog = makeCharacterBuildCatalog({
      ...defaultCatalog(),
      species: [elfLanguage],
      spells: getDrowHeritageSpellCatalog(),
    })
    const context = createPopulatedStandaloneBuilderContextFixture({ catalog })
    const seedBase = seedForAdjacentContinue('species', {
      species: { speciesId: elfLanguage.id, heritageId: 'high-elf' },
      choiceSelections: { [heritageChoiceKey(elfLanguage.id)]: ['high-elf'] },
    })
    const languageChoiceSetId = heritageLanguageChoiceSetId(seedBase, context)
    const seed = {
      ...seedBase,
      choiceSelections: {
        ...seedBase.choiceSelections,
        [languageChoiceSetId]: ['elvish'],
      },
    }
    renderBuilderShell(seed, 'species', { catalog })
    await screen.findByRole('heading', { name: 'Species', level: 2 })
    const store = storeFor(context)

    const childSection = screen.getByText('Elven Lineage (optional)').closest('section')!
    await user.click(within(childSection).getByRole('button', { name: /Change lineage/i }))
    await user.click(screen.getByRole('button', { name: 'Select Wood Elf' }))
    await screen.findByText('Change lineage to Wood Elf?')
    const swapDialog = screen.getByRole('dialog')
    expect(within(swapDialog).getByText(/Elvish/i)).toBeInTheDocument()

    await user.click(within(swapDialog).getByRole('button', { name: 'Keep High Elf' }))
    await waitFor(() =>
      expect(screen.queryByText('Change lineage to Wood Elf?')).not.toBeInTheDocument(),
    )
    expect(store.getState().draft.species.heritageId).toBe('high-elf')

    await user.click(screen.getByRole('button', { name: 'Select Wood Elf' }))
    const confirmSwapDialog = await screen.findByRole('dialog')
    await user.click(within(confirmSwapDialog).getByRole('button', { name: 'Change lineage' }))
    await waitFor(() => expect(store.getState().draft.species.heritageId).toBe('wood-elf'))
    expect(store.getState().draft.choiceSelections[languageChoiceSetId]).toBeUndefined()
    expect(store.getState().draft.choiceSelections[heritageChoiceKey(elfLanguage.id)]).toEqual([
      'wood-elf',
    ])
  })
})

describe('builder catalog selection shared behavior — class adapters', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'sessionStorage',
      (() => {
        const storage = new Map<string, string>()
        return {
          getItem: (key: string) => storage.get(key) ?? null,
          setItem: (key: string, value: string) => storage.set(key, value),
          removeItem: (key: string) => storage.delete(key),
          clear: () => storage.clear(),
        }
      })(),
    )
  })

  it('surfaces Retry when subclass lookup failed for the committed class', async () => {
    const user = userEvent.setup()
    const onCatalogRefetch = vi.fn()
    const fighterId = storedFighterClassStored.id
    const catalog = makeCharacterBuildCatalog({
      ...defaultCatalog(),
      subclasses: [],
      subclassListLoadFailedClassIds: [fighterId],
    })
    const seed = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighterId, level: 3 as const },
      currentStepId: 'class' as const,
    }
    renderBuilderShell(seed, 'class', { catalog, onCatalogRefetch })
    await screen.findByText(/Could not load subclasses for Fighter/i)
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(onCatalogRefetch).toHaveBeenCalledOnce()
  })
})

function installSessionStorageMock(): void {
  const storage = new Map<string, string>()
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
    clear: () => storage.clear(),
  })
}

describe.each([
  {
    route: 'class' as const,
    stepLabel: 'Class',
    railReturnLabel: /Class/i,
    repairCopy: /Your selected subclass is no longer available/i,
    blockingValidationMessage: formatFieldMessage(
      characterBuilderValidationMessages.subclassNotInCatalog(),
    ),
    continueNextHeading: 'Abilities',
    buildStepSeed(): CharacterBuilderDraft {
      const fighterId = storedFighterClassStored.id
      const invalidSubclassId = `${fighterId.split(':')[0]}:phantom-subclass`
      return seedForAdjacentContinue('class', {
        class: { classId: fighterId, level: 3 as const, subclassId: invalidSubclassId },
      })
    },
  },
  {
    route: 'species' as const,
    stepLabel: 'Species',
    railReturnLabel: /Species/i,
    repairCopy: /Your selected lineage is no longer available/i,
    blockingValidationMessage: formatFieldMessage(
      characterBuilderValidationMessages.heritageUnavailable(),
    ),
    continueNextHeading: 'Class',
    buildStepSeed(): CharacterBuilderDraft {
      const elf = pickSpecies('elf')
      return seedForAdjacentContinue('species', {
        species: { speciesId: elf.id, heritageId: 'restricted' },
        choiceSelections: { [heritageChoiceKey(elf.id)]: ['restricted'] },
      })
    },
  },
])('invalid saved child repair in CharacterBuilderShell ($route)', (fixture) => {
  beforeEach(() => {
    installSessionStorageMock()
  })

  it('surfaces repair, blocks Continue and Create, then allows Continue after Remove', async () => {
    const user = userEvent.setup()
    const stepSeed = fixture.buildStepSeed()
    renderBuilderShell(stepSeed, fixture.route)
    await screen.findByRole('heading', { name: fixture.stepLabel, level: 2 })
    const stepPanel = screen.getByRole('region', { name: fixture.stepLabel })

    expect(within(stepPanel).getByText(fixture.repairCopy)).toBeInTheDocument()
    expect(within(stepPanel).getByRole('button', { name: 'Remove' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByRole('heading', { name: fixture.stepLabel, level: 2 })).toBeInTheDocument()
    expect(screen.getAllByText(fixture.blockingValidationMessage).length).toBeGreaterThan(0)

    const stepRail = screen.getByRole('navigation', { name: 'Character builder steps' })
    await user.click(within(stepRail).getByRole('button', { name: /Review/i }))
    await screen.findByRole('heading', { name: 'Review', level: 2 })
    await user.click(screen.getByRole('button', { name: 'Create character' }))
    expect(screen.getByRole('heading', { name: 'Review', level: 2 })).toBeInTheDocument()
    expect(screen.getAllByText(fixture.blockingValidationMessage).length).toBeGreaterThan(0)

    await user.click(within(stepRail).getByRole('button', { name: fixture.railReturnLabel }))
    await screen.findByRole('heading', { name: fixture.stepLabel, level: 2 })

    await user.click(screen.getByRole('button', { name: 'Remove' }))
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    await screen.findByRole('heading', { name: fixture.continueNextHeading, level: 2 })
  })
})

describe('invalid saved child repair when adapters would hide the child region', () => {
  beforeEach(() => {
    installSessionStorageMock()
  })

  it('surfaces remove when subclassing rules are disabled but a subclass remains on the draft', async () => {
    const user = userEvent.setup()
    const fighterId = storedFighterClassStored.id
    const champion =
      pickSubclassesForClass('fighter').find((entry) => entry.slug === 'champion') ??
      pickSubclassesForClass('fighter')[0]!
    const catalog = defaultCatalog()
    const baseContext = createPopulatedStandaloneBuilderContextFixture({ catalog })
    const context = {
      ...baseContext,
      characterCreationRules: {
        ...baseContext.characterCreationRules,
        subclasses: { enabled: false },
      },
    }
    const stepSeed = seedForAdjacentContinue('class', {
      class: { classId: fighterId, level: 3 as const, subclassId: champion.id },
    })
    resetCharacterBuilderStoreCache()
    const hostProps = createCharacterBuilderHostProps(context, {
      context,
      seed: stepSeed,
      onSeedApplied: vi.fn(),
    })
    const queryClient = makeTestQueryClient()
    queryClient.setQueryData(sessionQueryKey, makeAuthMe(makeSessionUser({ id: TEST_USER_ID })))
    renderWithProviders(<CharacterBuilderShell {...hostProps} />, { queryClient })

    const blockingValidationMessage = formatFieldMessage(
      characterBuilderValidationMessages.subclassChoicesDisabled(),
    )
    await screen.findByRole('heading', { name: 'Class', level: 2 })
    const classStepPanel = screen.getByRole('region', { name: 'Class' })
    expect(
      within(classStepPanel).getByText(/Your selected subclass is no longer available/i),
    ).toBeInTheDocument()
    expect(within(classStepPanel).getByRole('button', { name: 'Remove' })).toBeInTheDocument()
    expect(screen.queryByText(champion.name)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getAllByText(blockingValidationMessage).length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: 'Remove' }))
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    await screen.findByRole('heading', { name: 'Abilities', level: 2 })
  })

  it('surfaces remove when species heritage choose is greater than one but a stored id remains', async () => {
    const user = userEvent.setup()
    const elf = pickSpecies('elf')
    const multipleElf = { ...elf, heritage: { ...elf.heritage!, choose: 2 } }
    const catalog = makeCharacterBuildCatalog({
      ...defaultCatalog(),
      species: [multipleElf, pickSpecies('dwarf')],
    })
    const stepSeed = seedForAdjacentContinue('species', {
      species: { speciesId: elf.id, heritageId: 'restricted' },
      choiceSelections: { [heritageChoiceKey(elf.id)]: ['restricted'] },
    })
    renderBuilderShell(stepSeed, 'species', { catalog })

    const blockingValidationMessage = formatFieldMessage(
      characterBuilderValidationMessages.heritageUnavailable(),
    )
    await screen.findByRole('heading', { name: 'Species', level: 2 })
    const speciesStepPanel = screen.getByRole('region', { name: 'Species' })
    expect(
      within(speciesStepPanel).getByText(
        /The builder can’t yet handle multiple choices for Elven Lineage/i,
      ),
    ).toBeInTheDocument()
    expect(
      within(speciesStepPanel).getByText(/We couldn't verify your choice for Elven Lineage/i),
    ).toBeInTheDocument()
    expect(within(speciesStepPanel).getByText(/Remove it to continue/i)).toBeInTheDocument()
    expect(within(speciesStepPanel).getByRole('button', { name: 'Remove' })).toBeInTheDocument()
    expect(screen.queryByText(/restricted/i)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getAllByText(blockingValidationMessage).length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: 'Remove' }))
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    await screen.findByRole('heading', { name: 'Class', level: 2 })
  })

  it('surfaces remove when committed species has no heritage block but a stored id remains', async () => {
    const user = userEvent.setup()
    const elf = pickSpecies('elf')
    const { heritage: _heritage, ...elfWithoutHeritageBlock } = elf
    const catalog = makeCharacterBuildCatalog({
      ...defaultCatalog(),
      species: [elfWithoutHeritageBlock, pickSpecies('dwarf')],
    })
    const stepSeed = seedForAdjacentContinue('species', {
      species: { speciesId: elf.id, heritageId: 'high-elf' },
      choiceSelections: { [heritageChoiceKey(elf.id)]: ['high-elf'] },
    })
    renderBuilderShell(stepSeed, 'species', { catalog })

    const blockingValidationMessage = formatFieldMessage(
      characterBuilderValidationMessages.heritageUnavailable(),
    )
    await screen.findByRole('heading', { name: 'Species', level: 2 })
    const speciesStepPanel = screen.getByRole('region', { name: 'Species' })
    expect(
      within(speciesStepPanel).getByText(
        formatFieldMessage(
          characterBuilderStepSelectionMessages.choiceForGroupVerifyFailed({
            group: getSpeciesHeritageKindLabel(),
          }),
        ),
      ),
    ).toBeInTheDocument()
    expect(within(speciesStepPanel).getByText(/Remove it to continue/i)).toBeInTheDocument()
    expect(within(speciesStepPanel).getByRole('button', { name: 'Remove' })).toBeInTheDocument()
    expect(screen.queryByText(/high elf/i)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getAllByText(blockingValidationMessage).length).toBeGreaterThan(0)

    const stepRail = screen.getByRole('navigation', { name: 'Character builder steps' })
    await user.click(within(stepRail).getByRole('button', { name: /Review/i }))
    await screen.findByRole('heading', { name: 'Review', level: 2 })
    await user.click(screen.getByRole('button', { name: 'Create character' }))
    expect(screen.getByRole('heading', { name: 'Review', level: 2 })).toBeInTheDocument()
    expect(screen.getAllByText(blockingValidationMessage).length).toBeGreaterThan(0)

    await user.click(within(stepRail).getByRole('button', { name: /Species/i }))
    await screen.findByRole('heading', { name: 'Species', level: 2 })

    await user.click(screen.getByRole('button', { name: 'Remove' }))
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    await screen.findByRole('heading', { name: 'Class', level: 2 })
  })
})

describe('builder catalog selection stale feedback in shell', () => {
  beforeEach(() => {
    installSessionStorageMock()
  })

  it('shows stale copy on the class step after a failed graph confirmation', async () => {
    const user = userEvent.setup()
    const fighterId = storedFighterClassStored.id
    const wizard = pickClass('wizard')
    const athletics = pickSkillProficiency('athletics')
    const catalog = makeCharacterBuildCatalog({
      classes: [storedFighterClassStored, wizard],
      skillProficiencies: [athletics],
      subclasses: pickSubclassesForClass('fighter'),
    })
    const context = createPopulatedStandaloneBuilderContextFixture({ catalog })
    const skillChoiceSetId = `class:${fighterId}:class-skills`
    const seed = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighterId, level: 1 as const },
      choiceSelections: { [skillChoiceSetId]: [athletics.id] },
      currentStepId: 'class' as const,
    }
    const hostProps = createCharacterBuilderHostProps(context, {
      context,
      seed,
      onSeedApplied: vi.fn(),
    })
    const queryClient = makeTestQueryClient()
    queryClient.setQueryData(sessionQueryKey, makeAuthMe(makeSessionUser({ id: TEST_USER_ID })))
    renderWithProviders(<CharacterBuilderShell {...hostProps} />, { queryClient })

    await screen.findByRole('heading', { name: 'Class', level: 2 })
    await user.click(screen.getByRole('button', { name: /^Change class/ }))
    await user.click(screen.getByRole('button', { name: 'Select Wizard' }))
    await screen.findByText('Change class to Wizard?')

    const scope = resolveCharacterBuilderDraftScope(context, TEST_USER_ID)
    const store = getCharacterBuilderStore(
      resolveCharacterBuilderDraftKey(scope!, { surface: 'dashboard' }),
      scope!,
    )
    const staleDraft = {
      ...store.getState().draft,
      class: { classId: wizard.id, level: 1 as const },
    }
    store.setState({ draft: staleDraft })

    await user.click(screen.getByRole('button', { name: 'Change class' }))
    expect(await screen.findByText(STALE)).toBeInTheDocument()
    expect(screen.queryByRole('alert', { name: /could not apply/i })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Change class/ })).toBeInTheDocument()
  })

  it('shows stale copy on the species step after a failed graph confirmation', async () => {
    const user = userEvent.setup()
    const elf = pickSpecies('elf')
    const dwarf = pickSpecies('dwarf')
    const catalog = makeCharacterBuildCatalog({
      classes: [storedFighterClassStored, pickClass('wizard')],
      species: [elf, dwarf],
      subclasses: pickSubclassesForClass('fighter'),
      spells: getDrowHeritageSpellCatalog(),
    })
    const context = createPopulatedStandaloneBuilderContextFixture({ catalog })
    const seed = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: elf.id, heritageId: 'high-elf' },
      choiceSelections: { [heritageChoiceKey(elf.id)]: ['high-elf'] },
      currentStepId: 'species' as const,
    }
    resetCharacterBuilderStoreCache()
    const hostProps = createCharacterBuilderHostProps(context, {
      context,
      seed,
      onSeedApplied: vi.fn(),
    })
    const queryClient = makeTestQueryClient()
    queryClient.setQueryData(sessionQueryKey, makeAuthMe(makeSessionUser({ id: TEST_USER_ID })))
    renderWithProviders(<CharacterBuilderShell {...hostProps} />, { queryClient })

    await screen.findByRole('heading', { name: 'Species', level: 2 })
    await user.click(screen.getByRole('button', { name: /^Change species/ }))
    await user.click(screen.getByRole('button', { name: 'Select Dwarf' }))
    await screen.findByText('Change species to Dwarf?')

    const store = storeFor(context)
    const staleDraft = {
      ...store.getState().draft,
      species: { speciesId: dwarf.id },
    }
    store.setState({ draft: staleDraft })

    await user.click(screen.getByRole('button', { name: 'Change species' }))
    expect(await screen.findByText(STALE)).toBeInTheDocument()
  })
})
