import type { CharacterBuildContext, CharacterBuildCatalog } from '../context'
import type { CharacterBuilderDraft } from '../draft/draft'
import type { ChoiceSet } from '../choice-set'
import { resolveAvailableChoices } from '../resolvers/registry/resolve-choices'
import {
  resolveCharacterBuildLoadout,
  type CharacterBuildLoadout,
  type CharacterBuildLoadoutFailure,
} from '../assembly/resolve-character-build-loadout'
import { applyChoiceSetCompletenessPolicy } from './apply-choice-set-completeness-policy'
import { resolveChoiceSetStatuses, type ChoiceSetStatus } from './choice-set-status'
import {
  DEFAULT_CHARACTER_BUILD_COMPLETENESS,
  type CharacterBuildCompleteness,
} from '../build-completeness'

const CATALOG_COLLECTION_KEYS = [
  'species',
  'classes',
  'subclasses',
  'spells',
  'equipment',
  'skillProficiencies',
  'organizations',
  'feats',
  'languages',
] as const satisfies ReadonlyArray<keyof CharacterBuildCatalog>

export type CharacterBuildCatalogReadiness = 'unavailable' | 'ready'

export type CharacterBuildResolution = {
  readonly draft: CharacterBuilderDraft
  readonly context: CharacterBuildContext
  readonly catalog: CharacterBuildCatalogReadiness
  readonly choices:
    | { status: 'unavailable'; reason: 'catalog_unavailable' }
    | { status: 'ready'; choiceSets: readonly ChoiceSet[]; statuses: readonly ChoiceSetStatus[] }
  readonly loadout:
    | { status: 'unavailable'; reason: 'catalog_unavailable' | 'choices_unavailable' }
    | { status: 'blocked'; reason: CharacterBuildLoadoutFailure }
    | { status: 'ready'; loadout: CharacterBuildLoadout }
}

/** True when every required catalog collection is present as an array. */
export function isCharacterBuildCatalogIndexed(catalog: CharacterBuildCatalog): boolean {
  return CATALOG_COLLECTION_KEYS.every((key) => {
    if (key === 'subclasses') {
      return catalog.subclasses === undefined || Array.isArray(catalog.subclasses)
    }
    return Array.isArray(catalog[key])
  })
}

export function resolutionChoiceSets(
  resolution: CharacterBuildResolution,
): readonly ChoiceSet[] | null {
  if (resolution.choices.status === 'unavailable') return null
  return resolution.choices.choiceSets
}

export function resolutionChoiceSetStatuses(
  resolution: CharacterBuildResolution,
): readonly ChoiceSetStatus[] {
  if (resolution.choices.status === 'unavailable') return []
  return resolution.choices.statuses
}

/**
 * Single mechanical resolution for preview, validation, advisories, prune, and finalize.
 * Holds draft and context references only — not a second editable draft.
 */
export type ResolveCharacterBuildOptions = {
  completeness?: CharacterBuildCompleteness
}

export function resolveCharacterBuild(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  options: ResolveCharacterBuildOptions = {},
): CharacterBuildResolution {
  const completeness = options.completeness ?? DEFAULT_CHARACTER_BUILD_COMPLETENESS
  if (!isCharacterBuildCatalogIndexed(context.catalog)) {
    return {
      draft,
      context,
      catalog: 'unavailable',
      choices: { status: 'unavailable', reason: 'catalog_unavailable' },
      loadout: { status: 'unavailable', reason: 'catalog_unavailable' },
    }
  }

  const choiceSets = applyChoiceSetCompletenessPolicy(
    resolveAvailableChoices(draft, context),
    completeness,
  )
  const statuses = resolveChoiceSetStatuses(choiceSets, draft.choiceSelections)

  const choices = {
    status: 'ready' as const,
    choiceSets,
    statuses,
  }

  const loadoutResult = resolveCharacterBuildLoadout(draft, context, choiceSets)
  const loadout = loadoutResult.ok
    ? { status: 'ready' as const, loadout: loadoutResult.loadout }
    : { status: 'blocked' as const, reason: loadoutResult }

  return {
    draft,
    context,
    catalog: 'ready',
    choices,
    loadout,
  }
}
