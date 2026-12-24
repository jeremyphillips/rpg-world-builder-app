import {
  assembleCharacterProficiencies,
  assembleCharacterFeats,
  assembleClassSpellcasting,
  assembleFeatGrantedSpells,
  assembleGrantedSpells,
  characterWealthFromGrant,
  resolveBuilderAbilityScoreBreakdown,
  EMPTY_CHARACTER_EQUIPMENT,
  getCharacterBuilderTotalLevel,
  mergeCharacterSpellEntries,
  resolutionChoiceSets,
  resolveSelectedHeritageOptionId,
  resolveUnresolvedChoiceSetSummaries,
  type CharacterBuildCatalogIndex,
  type CharacterBuilderDraft,
  type CharacterBuildContext,
  type CharacterBuildResolution,
  type ChoiceSet,
  type XpProgressionBody,
} from '@rpg/contracts'

import {
  formatBuilderDraftCharacterSummary,
  PREVIEW_UNNAMED_CHARACTER,
} from '../builder-preview/preview-identity-summary'
import { equipmentReferenceScopeFromCharacterRulesScope } from '../detail/equipment-reference-scope.lib'
import { buildCharacterDetailViewModel } from './character-detail-view-model.lib'
import type {
  CharacterDetailProjectionCompleteness,
  CharacterDetailSource,
} from './character-detail-source.lib'

const DETAIL_PREVIEW_PLACEHOLDER_ID = 'character-detail-preview'

export type ProjectCharacterDraftDetailSourceInput = {
  draft: CharacterBuilderDraft
  context: CharacterBuildContext
  catalogIndex: CharacterBuildCatalogIndex
  resolution: CharacterBuildResolution
  xpProgression: Pick<XpProgressionBody, 'entries'>
}

function choiceSetsFromResolution(resolution: CharacterBuildResolution): readonly ChoiceSet[] {
  return resolutionChoiceSets(resolution) ?? []
}

function resolveDraftEquipment(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  resolution: CharacterBuildResolution,
) {
  const rules = context.characterCreationRules
  const isLevelZeroNpc = draft.class.level === 0 && rules.levelZeroNpcs.enabled

  const emptyWealth = characterWealthFromGrant(undefined)

  if (isLevelZeroNpc) {
    return {
      equipment: EMPTY_CHARACTER_EQUIPMENT,
      wealth: emptyWealth,
    }
  }

  if (!draft.class.classId && draft.class.level > 0) {
    return {
      equipment: EMPTY_CHARACTER_EQUIPMENT,
      wealth: emptyWealth,
    }
  }

  if (resolution.loadout.status === 'ready') {
    const { equipment, wealth } = resolution.loadout.loadout
    return { equipment, wealth }
  }

  return {
    equipment: EMPTY_CHARACTER_EQUIPMENT,
    wealth: emptyWealth,
  }
}

function resolveDraftSpells(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  catalogIndex: CharacterBuildCatalogIndex,
  choiceSets: readonly ChoiceSet[],
) {
  const classId = draft.class.classId
  const characterClass = classId ? catalogIndex.classes.get(classId) : undefined
  const isLevelZeroNpc =
    draft.class.level === 0 && context.characterCreationRules.levelZeroNpcs.enabled

  if (!characterClass || isLevelZeroNpc) {
    return []
  }

  return mergeCharacterSpellEntries(
    mergeCharacterSpellEntries(
      assembleClassSpellcasting(draft, context, choiceSets),
      assembleGrantedSpells(draft, catalogIndex, characterClass),
    ),
    assembleFeatGrantedSpells(draft, choiceSets, catalogIndex, context),
  )
}

function resolveDraftDetailProficiencies(
  draft: CharacterBuilderDraft,
  args: ProjectCharacterDraftDetailSourceInput,
  characterClass: ReturnType<CharacterBuildCatalogIndex['classes']['get']>,
): CharacterDetailSource['proficiencies'] {
  const { catalogIndex, context, resolution } = args
  const resolvedChoiceSets = choiceSetsFromResolution(resolution)

  if (!characterClass && !draft.species.speciesId) {
    return { skills: [], weapons: [], armor: [], tools: [], languages: [] }
  }

  return assembleCharacterProficiencies(
    draft,
    catalogIndex,
    resolvedChoiceSets,
    characterClass,
    context,
  )
}

function resolveDraftDetailClassEntries(
  draft: CharacterBuilderDraft,
): CharacterDetailSource['classes'] {
  const classId = draft.class.classId
  if (classId) {
    return [
      {
        classId,
        level: draft.class.level,
        ...(draft.class.subclassId ? { subclassId: draft.class.subclassId } : {}),
      },
    ]
  }
  if (draft.class.level > 0) return [{ level: draft.class.level }]
  return []
}

function resolveDraftDetailSpecies(
  draft: CharacterBuilderDraft,
): CharacterDetailSource['species'] | undefined {
  const speciesId = draft.species.speciesId
  if (!speciesId) return undefined

  return {
    id: speciesId,
    ...(draft.species.heritageId ? { heritageId: draft.species.heritageId } : {}),
  }
}

function buildDetailSourceFromDraft(
  draft: CharacterBuilderDraft,
  args: ProjectCharacterDraftDetailSourceInput,
): CharacterDetailSource {
  const { catalogIndex, context, resolution } = args
  const resolvedChoiceSets = choiceSetsFromResolution(resolution)
  const classId = draft.class.classId
  const characterClass = classId ? catalogIndex.classes.get(classId) : undefined
  const { equipment, wealth } = resolveDraftEquipment(draft, context, resolution)
  const species = resolveDraftDetailSpecies(draft)
  const abilityBreakdown = resolveBuilderAbilityScoreBreakdown(draft, catalogIndex, context)

  return {
    id: DETAIL_PREVIEW_PLACEHOLDER_ID,
    name: draft.identity.name?.trim() || PREVIEW_UNNAMED_CHARACTER,
    identitySummary: formatBuilderDraftCharacterSummary(draft, catalogIndex, context),
    ...(draft.identity.gender ? { gender: draft.identity.gender } : {}),
    ...(species ? { species } : {}),
    classes: resolveDraftDetailClassEntries(draft),
    ...(Object.keys(abilityBreakdown.effective).length > 0
      ? {
          abilityScores: abilityBreakdown.effective,
          abilityScoreBase: abilityBreakdown.base,
          abilityScoreBonuses: abilityBreakdown.bonusByAbility,
        }
      : {}),
    proficiencies: resolveDraftDetailProficiencies(draft, args, characterClass),
    spells: resolveDraftSpells(draft, context, catalogIndex, resolvedChoiceSets),
    equipment,
    wealth,
    feats: assembleCharacterFeats(draft, catalogIndex, context),
    ...(draft.identity.narrative ? { narrative: draft.identity.narrative } : {}),
    ...(draft.identity.alignment ? { alignment: draft.identity.alignment } : {}),
  }
}

function assessDraftDetailCompleteness(
  draft: CharacterBuilderDraft,
  choiceSets: readonly ChoiceSet[],
): CharacterDetailProjectionCompleteness {
  const unresolved = resolveUnresolvedChoiceSetSummaries(draft, choiceSets)
  const hasAbilityScores =
    draft.abilities.scores !== undefined && Object.keys(draft.abilities.scores).length > 0

  const isComplete =
    unresolved.length === 0 &&
    Boolean(draft.identity.name?.trim()) &&
    Boolean(draft.species.speciesId) &&
    hasAbilityScores

  return { showPreviewNotice: !isComplete }
}

export function projectCharacterDraftDetailSource(args: ProjectCharacterDraftDetailSourceInput): {
  viewModel: ReturnType<typeof buildCharacterDetailViewModel>
  completeness: CharacterDetailProjectionCompleteness
} {
  const { draft, context, catalogIndex } = args
  const species = draft.species.speciesId && catalogIndex.species.get(draft.species.speciesId)
  const verifiedDraft =
    draft.species.heritageId &&
    (!species || !resolveSelectedHeritageOptionId(draft, species, context))
      ? { ...draft, species: { ...draft.species, heritageId: undefined } }
      : draft
  const source = buildDetailSourceFromDraft(verifiedDraft, args)
  const completeness = assessDraftDetailCompleteness(
    args.draft,
    choiceSetsFromResolution(args.resolution),
  )

  return {
    viewModel: buildCharacterDetailViewModel({
      source,
      catalogIndex: args.catalogIndex,
      rules: args.context.characterCreationRules,
      summaryContext: args.context,
      equipmentReferenceScope: equipmentReferenceScopeFromCharacterRulesScope(
        args.context.rulesScope,
      ),
      xpProgression: args.xpProgression,
    }),
    completeness,
  }
}

export function projectCharacterBuilderDraftDetailPreview(
  resolution: CharacterBuildResolution,
  catalogIndex: CharacterBuildCatalogIndex,
) {
  return projectCharacterDraftDetailSource({
    draft: resolution.draft,
    context: resolution.context,
    catalogIndex,
    resolution,
    xpProgression: { entries: [] },
  })
}

/** @internal Test hook for draft-only source assembly. */
export function buildCharacterDetailSourceFromDraftForTests(
  args: ProjectCharacterDraftDetailSourceInput,
): CharacterDetailSource {
  return buildDetailSourceFromDraft(args.draft, args)
}

export { getCharacterBuilderTotalLevel }
