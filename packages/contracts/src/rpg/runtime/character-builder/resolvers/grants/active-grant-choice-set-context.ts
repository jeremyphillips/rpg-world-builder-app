import { resolveTraitDisplayName } from '../../../../content/naming/resolve-trait-display-name'
import { resolvedDisplayNameName } from '../../../../primitives/identity/resolved-display-name'
import type { ChoiceSourceType, ChoiceSetOwnerKind } from '../../choice-set'
import type { CharacterBuildCatalogIndex } from '../../context'
import type { ActiveGrantOccurrence } from './collect-active-character-grants'
import type { GrantChoiceSetContext } from './grant-choice-sets'

export function sourceTypeForActiveGrantOccurrence(
  occurrence: ActiveGrantOccurrence,
): ChoiceSourceType {
  const kind = occurrence.sources[0]?.kind
  if (kind === 'classFeature' || kind === 'subclassFeature') return 'class'
  if (kind === 'heritageOption') return 'heritage'
  if (kind === 'speciesTrait') return 'species'
  return 'species'
}

export function slotForActiveGrantOccurrence(occurrence: ActiveGrantOccurrence): string {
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

function provenanceForActiveGrantOccurrence(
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
  slotOverride?: string,
): GrantChoiceSetContext {
  const source = occurrence.sources[0]
  return {
    sourceType: sourceTypeForActiveGrantOccurrence(occurrence),
    sourceId: source?.sourceId ?? 'unknown',
    slot: slotOverride ?? slotForActiveGrantOccurrence(occurrence),
    provenance: provenanceForActiveGrantOccurrence(occurrence, catalogIndex),
  }
}
