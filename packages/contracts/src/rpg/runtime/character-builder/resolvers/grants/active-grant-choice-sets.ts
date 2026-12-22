import type { CharacterClass } from '../../../../content/classes/class'
import type { ChoiceSet } from '../../choice-set'
import type {
  ExclusiveGrantOption,
  ExclusiveGrantSpellPickOption,
} from '../../../../content/lib/grants'
import type { CharacterBuildCatalogIndex, CharacterBuildContext } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import { buildChoiceSetId } from '../../choice-set'
import type { Spell } from '../../../../content/spell'
import { sortFeatGrantOccurrences } from '../feats/feat-grant-eligibility'
import {
  collectActiveCharacterGrants,
  type ActiveGrantOccurrence,
  type ActiveBuilderGrantContext,
} from './collect-active-character-grants'
import { contentGrantToChoiceSets, type GrantChoiceSetBuildContext } from './grant-choice-sets'
import {
  choiceSetContextForActiveOccurrence,
  slotForActiveGrantOccurrence,
} from './active-grant-choice-set-context'
export { choiceSetContextForActiveOccurrence } from './active-grant-choice-set-context'

export type ActiveGrantChoiceSetOptions = {
  draft: CharacterBuilderDraft
  characterClass?: CharacterClass
  buildContext?: CharacterBuildContext
}

function exclusiveOptionLabel(option: ExclusiveGrantOption): string {
  if (option.kind === 'featChoice') return 'Fighting Style feat'
  return 'Alternate cantrips'
}

function spellListClassSlug(
  option: ExclusiveGrantSpellPickOption,
  characterClass: CharacterClass | undefined,
): string | undefined {
  if (option.list.kind === 'owningClassSpellList') return characterClass?.slug
  return option.list.classSlug
}

function spellPickOptions(
  option: ExclusiveGrantSpellPickOption,
  catalogIndex: CharacterBuildCatalogIndex,
  characterClass: CharacterClass | undefined,
): ChoiceSet['options'] {
  const classSlug = spellListClassSlug(option, characterClass)
  if (!classSlug) return []

  return [...catalogIndex.spells.values()]
    .filter(
      (spell: Spell) => spell.classIds.includes(classSlug) && spell.level === option.spellLevel,
    )
    .sort((left, right) => left.name.localeCompare(right.name))
    .map((spell) => ({ id: spell.id, label: spell.name }))
}

function resolveExclusiveGrantChoiceSets(
  occurrence: ActiveGrantOccurrence,
  catalogIndex: CharacterBuildCatalogIndex,
  options: ActiveGrantChoiceSetOptions,
  buildBase: Omit<GrantChoiceSetBuildContext, 'occurrence'>,
): ChoiceSet[] {
  const grant = occurrence.grant
  if (grant.kind !== 'exclusiveGrantChoice') return []

  const branchConfiguration = options.draft.featConfigurations?.[occurrence.key]
  const selectedOptionId =
    branchConfiguration?.kind === 'exclusiveBranch' ? branchConfiguration.optionId : undefined

  if (!selectedOptionId) {
    const ctx = choiceSetContextForActiveOccurrence(occurrence, catalogIndex)
    return [
      {
        id: buildChoiceSetId(ctx.sourceType, ctx.sourceId, ctx.slot),
        sourceType: ctx.sourceType,
        sourceId: ctx.sourceId,
        choiceType: 'feat',
        min: 1,
        max: 1,
        options: grant.options.map((option) => ({
          id: option.id,
          label: exclusiveOptionLabel(option),
        })),
        required: false,
        provenance: ctx.provenance,
        label: 'Choose branch',
      },
    ]
  }

  const selected = grant.options.find((option) => option.id === selectedOptionId)
  if (!selected) return []

  const branchSlot = `${slotForActiveGrantOccurrence(occurrence)}:option:${selected.id}`
  const branchCtx = choiceSetContextForActiveOccurrence(occurrence, catalogIndex, branchSlot)

  if (selected.kind === 'featChoice') {
    return contentGrantToChoiceSets(selected, branchCtx, catalogIndex, {
      ...buildBase,
      occurrence,
    })
  }

  const spellOptions = spellPickOptions(selected, catalogIndex, options.characterClass)
  return [
    {
      id: buildChoiceSetId(branchCtx.sourceType, branchCtx.sourceId, branchCtx.slot),
      sourceType: branchCtx.sourceType,
      sourceId: branchCtx.sourceId,
      choiceType: 'cantrip',
      min: selected.choose,
      max: selected.choose,
      options: spellOptions,
      required: false,
      provenance: branchCtx.provenance,
      label: 'Choose cantrips',
    },
  ]
}

/** Derives grant ChoiceSets from the active cohort (choices, preview, validation). */
export function resolveChoiceSetsFromActiveCohort(
  cohort: readonly ActiveGrantOccurrence[],
  catalogIndex: CharacterBuildCatalogIndex,
  options?: ActiveGrantChoiceSetOptions,
): ChoiceSet[] {
  const featOccurrences = cohort.filter(
    (row) => row.grant.kind === 'featChoice' || row.grant.kind === 'exclusiveGrantChoice',
  )
  const orderedFeatOccurrences = sortFeatGrantOccurrences(featOccurrences, catalogIndex)

  const buildBase = options
    ? {
        draft: options.draft,
        orderedFeatOccurrences,
        characterClass: options.characterClass,
        buildContext: options.buildContext,
      }
    : undefined

  return cohort.flatMap((occurrence) => {
    if (occurrence.grant.kind === 'exclusiveGrantChoice') {
      if (!options || !buildBase) return []
      return resolveExclusiveGrantChoiceSets(occurrence, catalogIndex, options, buildBase)
    }

    return contentGrantToChoiceSets(
      occurrence.grant,
      choiceSetContextForActiveOccurrence(occurrence, catalogIndex),
      catalogIndex,
      buildBase ? { ...buildBase, occurrence } : undefined,
    )
  })
}

export function resolveActiveGrantChoiceSets(input: ActiveBuilderGrantContext): ChoiceSet[] {
  const cohort = collectActiveCharacterGrants(input)
  return resolveChoiceSetsFromActiveCohort(cohort, input.catalogIndex, {
    draft: input.draft,
    characterClass: input.characterClass,
    buildContext: input.buildContext,
  })
}

export function resolveActiveGrantChoiceSetsForDraft(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  characterClass?: CharacterClass,
): ChoiceSet[] {
  return resolveActiveGrantChoiceSets({ draft, catalogIndex, characterClass })
}
