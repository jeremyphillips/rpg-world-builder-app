import {
  subclassChoiceFeatureLevel,
  type CharacterClass,
  type ResolvedSubclass,
} from '../../../../content/classes/class'
import { resolveSubclassingRules } from '../../../../campaign/patches/campaign-subclassing-patch'
import { isContentCampaignEligible } from '../../../content-access/content-resolution-policy'
import { isContentPlayableFor } from '../../../content-access/content-resolution-policy'
import type { CharacterBuildContext } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import { isClassProgressionApplicable } from '../../progression/character-level-policy'
import { indexPlayableBuilderCatalog } from '../../preview/index-playable-builder-catalog'

export type BuilderSubclassAvailability = {
  rulesEnabled: boolean
  unlockLevel: number | undefined
  discoveryOptions: readonly ResolvedSubclass[]
  selectableOptions: readonly ResolvedSubclass[]
  /** Subclass list for the committed class parent failed to load (not a verified empty catalog). */
  subclassListLookupFailed: boolean
}

export function isBuilderSubclassListLookupFailed(
  context: CharacterBuildContext,
  classId: string,
): boolean {
  return (context.catalog.subclassListLoadFailedClassIds ?? []).includes(classId)
}

function subclassesForClass(
  subclasses: readonly ResolvedSubclass[],
  classId: string,
): ResolvedSubclass[] {
  return subclasses.filter((row) => row.classId === classId)
}

function isSubclassSelectable(
  subclass: ResolvedSubclass,
  context: CharacterBuildContext,
  characterClass: CharacterClass,
  level: number,
  rulesEnabled: boolean,
): boolean {
  if (!rulesEnabled) return false
  if (!isContentPlayableFor(subclass, context.playActor)) return false
  if (!isContentCampaignEligible(subclass)) return false

  const unlockLevel = subclassChoiceFeatureLevel(characterClass)
  if (unlockLevel === undefined) return false
  if (level < unlockLevel) return false

  return true
}

/** Resolves exploration vs selectable subclass options for the committed class on the draft. */
export function resolveBuilderSubclassAvailability(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): BuilderSubclassAvailability | null {
  const rulesEnabled = resolveSubclassingRules(context.characterCreationRules.subclasses).enabled

  if (!isClassProgressionApplicable(draft.class.level) || !draft.class.classId) {
    return null
  }

  const playable = indexPlayableBuilderCatalog(context)
  const characterClass = playable.classes.get(draft.class.classId)
  if (!characterClass) {
    return null
  }

  const unlockLevel = subclassChoiceFeatureLevel(characterClass)
  const subclassListLookupFailed = isBuilderSubclassListLookupFailed(context, draft.class.classId)
  const catalogSubclasses = context.catalog.subclasses ?? []
  const forParent = subclassesForClass(catalogSubclasses, draft.class.classId)

  const discoveryOptions = forParent.filter((row) => isContentPlayableFor(row, context.playActor))

  const selectableOptions = discoveryOptions.filter((row) =>
    isSubclassSelectable(row, context, characterClass, draft.class.level, rulesEnabled),
  )

  return {
    rulesEnabled,
    unlockLevel,
    discoveryOptions,
    selectableOptions,
    subclassListLookupFailed,
  }
}
