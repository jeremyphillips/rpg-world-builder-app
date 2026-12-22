import { describe, expect, it } from 'vitest'

import {
  collectActiveCharacterGrants,
  createEmptyCharacterBuilderDraft,
  heritageChoiceKey,
  indexCharacterBuildCatalog,
  resolutionChoiceSets,
  resolveCharacterBuild,
} from '@rpg/contracts'

import { loadSeedClasses } from '@rpg/catalog/classes'
import { loadSeedFeats } from '@rpg/catalog/feats'
import { loadSeedSpecies } from '@rpg/catalog/species'
import { loadSeedSpells } from '@rpg/catalog/spells'
import { pickSpecies } from '@/features/content'

import {
  createPopulatedStandaloneBuilderContextFixture,
  createStandaloneBuilderCatalogIndexFixture,
  standaloneEquipmentReferenceScope,
} from '../fixtures/character-builder-fixtures'
import { makePcCharacter } from '../fixtures/character-fixtures'
import { PREVIEW_UNNAMED_CHARACTER } from '../builder-preview/preview-identity-summary'
import { buildCharacterDetailViewModel, toCharacterDetailSource } from './character-display'
import {
  projectCharacterDraftDetailSource,
  projectCharacterBuilderDraftDetailPreview,
} from './character-detail-draft-projection.lib'

describe('character detail draft projection', () => {
  const context = createPopulatedStandaloneBuilderContextFixture()
  const catalogIndex = createStandaloneBuilderCatalogIndexFixture(context)

  it('matches persisted detail view models through toCharacterDetailSource', () => {
    const fromCharacter = buildCharacterDetailViewModel({
      source: toCharacterDetailSource(makePcCharacter()),
      catalogIndex,
      rules: context.characterCreationRules,
      equipmentReferenceScope: standaloneEquipmentReferenceScope,
      xpProgression: { entries: [{ level: 1, xpRequired: 0 }] },
    })

    expect(fromCharacter.identity.summary).toBe('Dwarf · Level 1 Fighter')
    expect(fromCharacter.hitPoints.max).toBe('11')
  })

  it('leaves empty drafts unnamed without invented scores or HP', () => {
    const draft = createEmptyCharacterBuilderDraft()
    const resolution = resolveCharacterBuild(draft, context)

    const { viewModel, completeness } = projectCharacterDraftDetailSource({
      draft,
      context,
      catalogIndex,
      resolution,
      xpProgression: { entries: [] },
    })

    expect(viewModel.identity.name).toBe(PREVIEW_UNNAMED_CHARACTER)
    expect(viewModel.abilities.every((tile) => tile.score === '—')).toBe(true)
    expect(viewModel.hitPoints.max).toBe('—')
    expect(viewModel.hitPoints.current).toBe('—')
    expect(completeness.showPreviewNotice).toBe(true)
  })

  it('keeps incomplete builder drafts on the same tolerant projector', () => {
    const draft = createEmptyCharacterBuilderDraft()
    draft.species.speciesId = 'srd-cc-5.2.1:dwarf'
    draft.class.classId = 'srd-cc-5.2.1:fighter'
    draft.class.level = 1

    const failed = projectCharacterBuilderDraftDetailPreview(
      resolveCharacterBuild(draft, context),
      catalogIndex,
    )

    expect(failed.completeness.showPreviewNotice).toBe(true)
    expect(failed.viewModel.speciesTraits.items.length).toBeGreaterThan(0)
    expect(failed.viewModel.hitPoints.max).toBe('—')
  })

  it('projects identity and species traits for partially filled drafts', () => {
    const draft = createEmptyCharacterBuilderDraft()
    draft.identity.name = 'Scout'
    draft.species.speciesId = 'srd-cc-5.2.1:dwarf'
    draft.class.classId = 'srd-cc-5.2.1:fighter'
    draft.class.level = 1

    const projected = projectCharacterBuilderDraftDetailPreview(
      resolveCharacterBuild(draft, context),
      catalogIndex,
    )

    expect(projected.viewModel.identity.name).toBe('Scout')
    expect(projected.viewModel.speciesTraits.items.length).toBeGreaterThan(0)
  })

  it('lists Blessed Warrior cantrips under Fighting Style without a fake feat row', () => {
    const context = createPopulatedStandaloneBuilderContextFixture({
      catalog: {
        species: loadSeedSpecies('srd-cc-5.2.1'),
        classes: loadSeedClasses('srd-cc-5.2.1'),
        subclasses: [],
        spells: loadSeedSpells('srd-cc-5.2.1'),
        equipment: [],
        skillProficiencies: [],
        organizations: [],
        feats: loadSeedFeats('srd-cc-5.2.1'),
        languages: [],
      },
    })
    const catalogIndex = indexCharacterBuildCatalog(context.catalog)
    const paladin = catalogIndex.classes.get('srd-cc-5.2.1:paladin')
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: paladin?.id, level: 2 },
      abilities: {
        method: 'manual' as const,
        scores: { str: 15, dex: 12, con: 14, int: 10, wis: 13, cha: 11 },
      },
    }
    const cohort = collectActiveCharacterGrants({
      draft,
      catalogIndex,
      characterClass: paladin,
      buildContext: context,
    })
    const fightingStyleOccurrence = cohort.find(
      (row) =>
        row.grant.kind === 'exclusiveGrantChoice' && row.sources[0]?.grantId === 'fighting-style',
    )
    expect(fightingStyleOccurrence).toBeDefined()

    const branchConfiguredDraft = {
      ...draft,
      featConfigurations: {
        [fightingStyleOccurrence!.key]: {
          kind: 'exclusiveBranch' as const,
          optionId: 'blessed-warrior',
        },
      },
    }
    const branchResolution = resolveCharacterBuild(branchConfiguredDraft, context)
    const cantripChoiceSet = resolutionChoiceSets(branchResolution)!.find(
      (set) => set.choiceType === 'cantrip' && set.id.includes('blessed-warrior'),
    )
    expect(cantripChoiceSet).toBeDefined()

    const withCantrips = {
      ...branchConfiguredDraft,
      choiceSelections: {
        [cantripChoiceSet!.id]: cantripChoiceSet!.options
          .slice(0, cantripChoiceSet!.max)
          .map((option) => option.id),
      },
    }
    const resolution = resolveCharacterBuild(withCantrips, context)
    const { viewModel } = projectCharacterDraftDetailSource({
      draft: withCantrips,
      context,
      catalogIndex,
      resolution,
      xpProgression: { entries: [] },
    })

    const fightingStyle = viewModel.classFeatures.items.find(
      (item) => item.label === 'Fighting Style',
    )
    expect(fightingStyle?.detail).toMatch(/Blessed Warrior cantrips:/i)
    expect(
      viewModel.feats.items.some(
        (item) => item.detail === 'blessed-warrior' || item.label === 'Blessed Warrior',
      ),
    ).toBe(false)
  })

  it('strips unverified heritage from builder detail identity summary', () => {
    const elf = pickSpecies('elf')
    const scopedContext = {
      ...context,
      catalog: { ...context.catalog, species: [...context.catalog.species, elf] },
    }
    const scopedIndex = createStandaloneBuilderCatalogIndexFixture(scopedContext)
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      identity: { name: 'Ari' },
      species: { speciesId: elf.id, heritageId: 'restricted' },
      choiceSelections: { [heritageChoiceKey(elf.id)]: ['restricted'] },
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 as const },
    }

    const projected = projectCharacterDraftDetailSource({
      draft,
      context: scopedContext,
      catalogIndex: scopedIndex,
      resolution: resolveCharacterBuild(draft, scopedContext),
      xpProgression: { entries: [] },
    })

    expect(projected.viewModel.identity.summary).toBe('Elf · Level 1 Fighter')
    expect(projected.viewModel.identity.summary).not.toMatch(/restricted/i)
  })
})
