import { resolveTraitDisplayName } from '../../../../content/naming/resolve-trait-display-name'
import { resolvedDisplayNameName } from '../../../../primitives/identity/resolved-display-name'
import type { Species } from '../../../../content/species'
import { resolvePlayableBuilderSpecies } from '../../preview/resolve-playable-builder-content'
import { buildChoiceSetId, type ChoiceSet } from '../../choice-set'
import type { CharacterBuildCatalogIndex, CharacterBuildContext } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'

export function heritageChoiceKey(speciesId: string) {
  return buildChoiceSetId('species', speciesId, 'heritage')
}

export function heritageSelectionKeys(draft: CharacterBuilderDraft) {
  return Object.keys(draft.choiceSelections).filter(
    (key) => key.startsWith('species:') && key.endsWith(':heritage'),
  )
}

/** A stored choice is a projection, never an alternate source of identity. */
export function resolveSelectedHeritageOptionId(
  draft: CharacterBuilderDraft,
  species: Species,
  context?: CharacterBuildContext,
): string | undefined {
  const id = draft.species.heritageId
  if (!id || species.id !== draft.species.speciesId || species.heritage?.choose !== 1) return
  const selected = draft.choiceSelections[heritageChoiceKey(species.id)]
  if (selected?.length !== 1 || selected[0] !== id || heritageSelectionKeys(draft).length !== 1)
    return
  const active = context ? resolvePlayableBuilderSpecies(context, [species])[0] : species
  if (!active?.heritage?.options.some((option) => option.id === id)) return
  return id
}

/** Draft-stored heritage option id for repair UI — not proof of playability. */
export function resolveStoredHeritageOptionId(
  draft: CharacterBuilderDraft,
  species: Species,
): string | undefined {
  if (species.id !== draft.species.speciesId || species.heritage?.choose !== 1) return
  if (draft.species.heritageId) return draft.species.heritageId
  const selected = draft.choiceSelections[heritageChoiceKey(species.id)]
  return selected?.length === 1 ? selected[0] : undefined
}

export function hasStoredHeritageSelection(
  draft: CharacterBuilderDraft,
  species: Species,
): boolean {
  return resolveStoredHeritageOptionId(draft, species) !== undefined
}

/** Builds species heritage trait ChoiceSets when the species defines heritage options. */
export function resolveSpeciesHeritageChoiceSets(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  context: CharacterBuildContext,
): ChoiceSet[] {
  const speciesId = draft.species.speciesId
  if (!speciesId) return []

  const source = catalogIndex.species.get(speciesId)
  if (!source?.heritage || source.heritage.choose !== 1) return []
  const [species] = resolvePlayableBuilderSpecies(context, [source])
  if (!species?.heritage) return []
  const visibleOptions = species.heritage.options
  if (visibleOptions.length === 0) return []

  return [
    {
      id: heritageChoiceKey(species.id),
      sourceType: 'species',
      sourceId: species.id,
      choiceType: 'trait',
      label: species.heritage.name,
      min: 0,
      max: species.heritage.choose,
      options: visibleOptions.map((option) => ({
        id: option.id,
        label: resolvedDisplayNameName(resolveTraitDisplayName(option)),
      })),
      required: false,
    },
  ]
}
