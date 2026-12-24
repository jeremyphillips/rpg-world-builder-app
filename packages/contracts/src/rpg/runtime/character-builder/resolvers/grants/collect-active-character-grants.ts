import { classFeaturesUnlockedAtLevel } from '../../../../content/classes/features/class-feature-availability'
import type { CharacterClass } from '../../../../content/classes/class'
import {
  isEffectiveAvailable,
  resolveDefaultSpeciesAccess,
  resolveEffectiveCampaignAccess,
  resolveEffectiveSpeciesTraitAccess,
  type ResolvedContentCampaignAccess,
} from '../../../../content/lib/campaign-access'
import type { ContentGrant } from '../../../../content/lib/grants'
import { isContentPlayableFor } from '../../../content-access/content-resolution-policy'
import type { CharacterSelectionSource } from '../../../character/sheet/selection-sources'
import type { CharacterBuildCatalogIndex, CharacterBuildContext } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import {
  expandGrantOccurrences,
  serializeGrantOccurrenceKey,
  type GrantOccurrenceHost,
  type GrantOccurrenceKey,
} from '../../../creature/grants/occurrences'
import type { CreatureTraitRow } from '../../../creature/grants/traits'
import { resolveSelectedHeritageOptionId } from '../species/resolve-species-heritage-choice-sets'

// ---------------------------------------------------------------------------
// Active builder grant cohort — one expansion pass for choices, validation,
// preview, and finalize assembly.
// ---------------------------------------------------------------------------

export type ActiveGrantOccurrence = {
  key: GrantOccurrenceKey
  grant: ContentGrant
  templateId?: string
  sources: CharacterSelectionSource[]
  unlockLevel: number
}

export type ActiveGrantCohort = readonly ActiveGrantOccurrence[]

type TraitSourceBinding = {
  trait: CreatureTraitRow
  host: GrantOccurrenceHost
  ownerId: string
  assignmentId: string
  sources: CharacterSelectionSource[]
  parentLevel: number
  unlockAxis: 'character' | 'owning-class'
}

type SpeciesWithAccess = {
  campaignAccess?: ResolvedContentCampaignAccess
}

function speciesTraitSources(speciesId: string, traitId: string): CharacterSelectionSource[] {
  return [{ kind: 'speciesTrait', sourceId: speciesId, grantId: traitId }]
}

function heritageSources(speciesId: string, optionId: string): CharacterSelectionSource[] {
  return [{ kind: 'heritageOption', sourceId: speciesId, grantId: optionId }]
}

function classFeatureSources(classId: string, featureId: string): CharacterSelectionSource[] {
  return [{ kind: 'classFeature', sourceId: classId, grantId: featureId }]
}

function subclassFeatureSources(subclassId: string, featureId: string): CharacterSelectionSource[] {
  return [{ kind: 'subclassFeature', sourceId: subclassId, grantId: featureId }]
}

function selectionSourcesWithGrantRow(
  sources: CharacterSelectionSource[],
  grantRowId: string,
): CharacterSelectionSource[] {
  return sources.map((source) => ({ ...source, grantRowId }))
}

function collectTraitBindings(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  characterClass: CharacterClass | undefined,
  context: CharacterBuildContext | undefined,
): TraitSourceBinding[] {
  const characterLevel = draft.class.level
  const bindings: TraitSourceBinding[] = []

  const speciesId = draft.species.speciesId
  if (speciesId) {
    const species = catalogIndex.species.get(speciesId)
    if (species) {
      const speciesAccess = resolveDefaultSpeciesAccess(
        (species as SpeciesWithAccess).campaignAccess,
      )

      for (const trait of species.traits) {
        const effective = resolveEffectiveSpeciesTraitAccess(speciesAccess, trait)
        if (!isEffectiveAvailable(effective)) continue
        if (context && !isContentPlayableFor({ campaignAccess: effective }, context.playActor)) {
          continue
        }
        bindings.push({
          trait,
          host: 'speciesTrait',
          ownerId: species.id,
          assignmentId: trait.id,
          sources: speciesTraitSources(species.id, trait.id),
          parentLevel: 1,
          unlockAxis: 'character',
        })
      }

      const heritageOptionId = resolveSelectedHeritageOptionId(draft, species, context)
      if (heritageOptionId) {
        const heritageOption = species.heritage?.options.find(
          (option) => option.id === heritageOptionId,
        )
        if (heritageOption) {
          const effective = resolveEffectiveCampaignAccess(
            speciesAccess,
            heritageOption.campaignAccess,
          )
          if (
            isEffectiveAvailable(effective) &&
            (!context || isContentPlayableFor({ campaignAccess: effective }, context.playActor))
          ) {
            bindings.push({
              trait: heritageOption,
              host: 'heritageOption',
              ownerId: species.id,
              assignmentId: heritageOptionId,
              sources: heritageSources(species.id, heritageOptionId),
              parentLevel: 1,
              unlockAxis: 'character',
            })
          }
        }
      }
    }
  }

  if (characterClass) {
    for (const feature of classFeaturesUnlockedAtLevel(characterClass.features, characterLevel)) {
      if (feature.kind === 'subclass-choice') continue
      bindings.push({
        trait: feature,
        host: 'classFeature',
        ownerId: characterClass.id,
        assignmentId: feature.id,
        sources: classFeatureSources(characterClass.id, feature.id),
        parentLevel: feature.level,
        unlockAxis: 'owning-class',
      })
    }
  }

  const subclassId = draft.class.subclassId
  if (subclassId) {
    const subclass = catalogIndex.subclasses.get(subclassId)
    if (
      subclass &&
      (!characterClass || subclass.classId === characterClass.id) &&
      (!context || isContentPlayableFor(subclass, context.playActor))
    ) {
      for (const feature of classFeaturesUnlockedAtLevel(subclass.features, characterLevel)) {
        bindings.push({
          trait: feature,
          host: 'subclassFeature',
          ownerId: subclass.id,
          assignmentId: feature.id,
          sources: subclassFeatureSources(subclass.id, feature.id),
          parentLevel: feature.level,
          unlockAxis: 'owning-class',
        })
      }
    }
  }

  return bindings
}

export type ActiveBuilderGrantContext = {
  draft: CharacterBuilderDraft
  catalogIndex: CharacterBuildCatalogIndex
  characterClass?: CharacterClass
  buildContext?: CharacterBuildContext
}

/** Collects eligible grant occurrences for the current builder resolution pass. */
export function collectActiveCharacterGrants(input: ActiveBuilderGrantContext): ActiveGrantCohort {
  const bindings = collectTraitBindings(
    input.draft,
    input.catalogIndex,
    input.characterClass,
    input.buildContext,
  )

  const retainSpeciesTraits =
    input.draft.class.level === 0 &&
    input.buildContext?.characterCreationRules.levelZeroNpcs.retainSpeciesTraits === true

  const occurrences = expandGrantOccurrences(
    bindings.map((binding) => ({
      trait: binding.trait,
      source: binding.sources,
      host: binding.host,
      ownerId: binding.ownerId,
      assignmentId: binding.assignmentId,
      parentLevel: binding.parentLevel,
      unlockAxis: binding.unlockAxis,
    })),
    {
      characterLevel: input.draft.class.level,
      ...(retainSpeciesTraits ? { speciesTraitsMaxCharacterLevel: 1 } : {}),
    },
  )

  return occurrences.map((occurrence) => ({
    key: occurrence.key,
    grant: occurrence.grant,
    ...(occurrence.templateId ? { templateId: occurrence.templateId } : {}),
    sources: selectionSourcesWithGrantRow(occurrence.source, occurrence.identity.grantRowId),
    unlockLevel: occurrence.unlock.level,
  }))
}

export function activeGrantOccurrenceKeyFromParts(parts: {
  host: GrantOccurrenceHost
  ownerId: string
  assignmentId: string
  grantRowId: string
}): GrantOccurrenceKey {
  return serializeGrantOccurrenceKey(parts)
}
