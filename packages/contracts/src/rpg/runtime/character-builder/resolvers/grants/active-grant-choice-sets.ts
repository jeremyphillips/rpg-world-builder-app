import type { CharacterClass } from '../../../../content/classes/class'
import { resolveTraitDisplayName } from '../../../../content/naming/resolve-trait-display-name'
import { resolvedDisplayNameName } from '../../../../primitives/identity/resolved-display-name'
import type { ChoiceSet, ChoiceSourceType, ChoiceSetOwnerKind } from '../../choice-set'
import type { CharacterBuildCatalogIndex } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import {
  collectActiveCharacterGrants,
  type ActiveGrantOccurrence,
  type ActiveBuilderGrantContext,
} from './collect-active-character-grants'
import { contentGrantToChoiceSets, type GrantChoiceSetContext } from './grant-choice-sets'

function sourceTypeForOccurrence(occurrence: ActiveGrantOccurrence): ChoiceSourceType {
  const kind = occurrence.sources[0]?.kind
  if (kind === 'classFeature' || kind === 'subclassFeature') return 'class'
  if (kind === 'heritageOption' || kind === 'speciesTrait') return 'species'
  return 'species'
}

function slotForOccurrence(occurrence: ActiveGrantOccurrence): string {
  const source = occurrence.sources[0]
  if (!source) return `occ:${occurrence.key}`

  if (source.kind === 'classFeature' || source.kind === 'subclassFeature') {
    return `feature:${source.grantId}:grant:${occurrence.grant.id}`
  }

  if (source.kind === 'heritageOption') {
    return `trait:heritage:${source.grantId}:grant:${occurrence.grant.id}`
  }

  return `trait:${source.grantId}:grant:${occurrence.grant.id}`
}

function provenanceForOccurrence(
  occurrence: ActiveGrantOccurrence,
  catalogIndex: CharacterBuildCatalogIndex,
): GrantChoiceSetContext['provenance'] {
  const source = occurrence.sources[0]
  if (!source) return undefined

  if (source.kind === 'classFeature' && source.grantId && source.sourceId) {
    const characterClass = catalogIndex.classes.get(source.sourceId)
    const feature = characterClass?.features.find((row) => row.id === source.grantId)
    return {
      ownerKind: 'class',
      ownerLabel: characterClass?.name ?? source.sourceId,
      featureLabel: feature?.name ?? source.grantId,
    }
  }

  if (source.kind === 'subclassFeature' && source.grantId && source.sourceId) {
    const subclass = catalogIndex.subclasses.get(source.sourceId)
    const feature = subclass?.features.find((row) => row.id === source.grantId)
    return {
      ownerKind: 'subclass',
      ownerLabel: subclass?.name ?? source.sourceId,
      featureLabel: feature?.name ?? source.grantId,
    }
  }

  if (!source.sourceId) return undefined

  const species = catalogIndex.species.get(source.sourceId)
  if (source.kind === 'heritageOption' && source.grantId) {
    const option = species?.heritage?.options.find((row) => row.id === source.grantId)
    const traitName = option
      ? resolvedDisplayNameName(resolveTraitDisplayName(option))
      : source.grantId
    return {
      ownerKind: 'heritage' satisfies ChoiceSetOwnerKind,
      ownerLabel: traitName,
      featureLabel: traitName,
    }
  }

  const trait = source.grantId
    ? species?.traits.find((row) => row.id === source.grantId)
    : undefined
  return {
    ownerKind: 'species',
    ownerLabel: species?.name ?? source.sourceId,
    featureLabel: trait ? resolvedDisplayNameName(resolveTraitDisplayName(trait)) : source.grantId,
  }
}

export function choiceSetContextForActiveOccurrence(
  occurrence: ActiveGrantOccurrence,
  catalogIndex: CharacterBuildCatalogIndex,
): GrantChoiceSetContext {
  const source = occurrence.sources[0]
  return {
    sourceType: sourceTypeForOccurrence(occurrence),
    sourceId: source?.sourceId ?? 'unknown',
    slot: slotForOccurrence(occurrence),
    provenance: provenanceForOccurrence(occurrence, catalogIndex),
  }
}

/** Derives grant ChoiceSets from the active cohort (choices, preview, validation). */
export function resolveChoiceSetsFromActiveCohort(
  cohort: readonly ActiveGrantOccurrence[],
  catalogIndex: CharacterBuildCatalogIndex,
): ChoiceSet[] {
  return cohort.flatMap((occurrence) =>
    contentGrantToChoiceSets(
      occurrence.grant,
      choiceSetContextForActiveOccurrence(occurrence, catalogIndex),
      catalogIndex,
    ),
  )
}

export function resolveActiveGrantChoiceSets(input: ActiveBuilderGrantContext): ChoiceSet[] {
  return resolveChoiceSetsFromActiveCohort(collectActiveCharacterGrants(input), input.catalogIndex)
}

export function resolveActiveGrantChoiceSetsForDraft(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  characterClass?: CharacterClass,
): ChoiceSet[] {
  return resolveActiveGrantChoiceSets({ draft, catalogIndex, characterClass })
}
