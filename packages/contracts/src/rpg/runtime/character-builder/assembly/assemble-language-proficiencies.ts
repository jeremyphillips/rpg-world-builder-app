import type { LanguageSeedOption } from '../../../vocab/language'
import type { CharacterClass } from '../../../content/classes/class'
import { resolveLanguageIdsFromGrantSet } from '../../creature/grants/languages'
import { collectActiveCharacterGrants } from '../resolvers/grants/collect-active-character-grants'
import {
  assembleLanguageProficiencyIds,
  LANGUAGE_GRANTS_SOURCE_ID,
  mergeLanguageProficiencyEntries,
} from '../../character/sheet/languages'
import type { CharacterProficiencies } from '../../character/sheet/proficiencies'
import type { CharacterSelectionSource } from '../../character/sheet/selection-sources'
import type { ChoiceSet } from '../choice-set'
import type { CharacterBuildCatalogIndex, CharacterBuildContext } from '../context'
import type { CharacterBuilderDraft } from '../draft/draft'
import { isBuilderLevelZeroClassless } from '../progression/character-level-policy'
import {
  LEVEL_ZERO_BASELINE_PROFICIENCY_SOURCE,
  levelZeroBaselineLanguageIds,
  levelZeroSpeciesLanguageIds,
  levelZeroSpeciesLanguageSource,
} from './level-zero-baseline-proficiency-entries'

// ---------------------------------------------------------------------------
// Character Builder language finalization — orchestrates creature primitives,
// draft selections, and character assembly into proficiency rows with sources.
// ---------------------------------------------------------------------------

export type CharacterLanguageAssemblyContext = Pick<
  CharacterBuildContext,
  'rulesetId' | 'characterCreationRules'
>

function characterCreationLanguageGrantSources(rulesetId: string): CharacterSelectionSource[] {
  return [{ kind: 'characterCreation', sourceId: rulesetId, grantId: LANGUAGE_GRANTS_SOURCE_ID }]
}

function characterCreationLanguageChoiceSources(choiceSet: ChoiceSet): CharacterSelectionSource[] {
  return [{ kind: 'characterCreation', sourceId: choiceSet.sourceId, grantId: choiceSet.id }]
}

function languageChoiceSetsFromList(choiceSets: readonly ChoiceSet[]): ChoiceSet[] {
  return choiceSets.filter((choiceSet) => choiceSet.choiceType === 'language')
}

function grantedLanguageIds(
  context: CharacterLanguageAssemblyContext,
  languages: readonly LanguageSeedOption[],
): string[] {
  return resolveLanguageIdsFromGrantSet({
    grantSet: context.characterCreationRules.proficiencyGrants.languages,
    languages,
  })
}

function selectedLanguageIds(
  draft: CharacterBuilderDraft,
  choiceSets: readonly ChoiceSet[],
): string[] {
  const ids: string[] = []

  for (const choiceSet of languageChoiceSetsFromList(choiceSets)) {
    ids.push(...(draft.choiceSelections[choiceSet.id] ?? []))
  }

  return ids
}

function sourcedGrantLanguageProficiencies(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  characterClass?: CharacterClass,
): CharacterProficiencies['languages'] {
  const entries: CharacterProficiencies['languages'] = []
  const cohort = collectActiveCharacterGrants({ draft, catalogIndex, characterClass })

  for (const occurrence of cohort) {
    if (occurrence.grant.kind !== 'languages') continue
    for (const language of occurrence.grant.languageIds) {
      entries.push({
        language,
        sources: occurrence.sources,
      })
    }
  }

  return entries
}

/** Returns finalized `proficiencies.languages` rows for preview/finalization. */
export function assembleLanguageProficiencyEntries(
  draft: CharacterBuilderDraft,
  context: CharacterLanguageAssemblyContext,
  languages: readonly LanguageSeedOption[],
  choiceSets: readonly ChoiceSet[],
  characterClass?: CharacterClass,
  buildContext?: CharacterBuildContext,
  catalogIndex?: CharacterBuildCatalogIndex,
): CharacterProficiencies['languages'] {
  const grantSources = characterCreationLanguageGrantSources(context.rulesetId)
  const grantedIds = grantedLanguageIds(context, languages)
  const selectedIds = selectedLanguageIds(draft, choiceSets)
  const assembled = assembleLanguageProficiencyIds({ grantedIds, selectedIds })

  const entries = assembled.items.flatMap((language) => {
    const rows: CharacterProficiencies['languages'] = []

    if (grantedIds.includes(language)) {
      rows.push({ language, sources: grantSources })
    }

    for (const choiceSet of languageChoiceSetsFromList(choiceSets)) {
      const selections = draft.choiceSelections[choiceSet.id] ?? []
      if (selections.includes(language)) {
        rows.push({
          language,
          sources: characterCreationLanguageChoiceSources(choiceSet),
        })
      }
    }

    return rows
  })

  const sourcedGrantEntries =
    catalogIndex !== undefined
      ? sourcedGrantLanguageProficiencies(draft, catalogIndex, characterClass)
      : []

  const levelZeroEntries: CharacterProficiencies['languages'] = []
  if (buildContext && isBuilderLevelZeroClassless(draft, buildContext)) {
    const rules = buildContext.characterCreationRules.levelZeroNpcs
    const species = draft.species.speciesId
      ? catalogIndex?.species.get(draft.species.speciesId)
      : undefined
    const baselineIds = levelZeroBaselineLanguageIds(rules, languages)
    const speciesIds = levelZeroSpeciesLanguageIds(species, rules)

    for (const language of baselineIds) {
      levelZeroEntries.push({
        language,
        sources: LEVEL_ZERO_BASELINE_PROFICIENCY_SOURCE,
      })
    }

    if (species) {
      const speciesSources = levelZeroSpeciesLanguageSource(species.id)
      for (const language of speciesIds) {
        levelZeroEntries.push({
          language,
          sources: speciesSources,
        })
      }
    }
  }

  return mergeLanguageProficiencyEntries([...entries, ...sourcedGrantEntries, ...levelZeroEntries])
}
