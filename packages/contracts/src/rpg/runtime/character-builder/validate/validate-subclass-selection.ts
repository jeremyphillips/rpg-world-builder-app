import { subclassChoiceFeatureLevel } from '../../../content/classes/class'
import { resolveSubclassingRules } from '../../../campaign/patches/campaign-subclassing-patch'
import { isContentCampaignEligible } from '../../content-access/content-resolution-policy'
import { isContentPlayableFor } from '../../content-access/content-resolution-policy'
import { characterBuilderValidationMessages } from '../messages/character-builder-messages'
import type { CharacterBuildContext } from '../context'
import type { CharacterBuilderDraft } from '../draft/draft'
import { indexCharacterBuildCatalog } from '../context'
import { isClassProgressionApplicable } from '../progression/character-level-policy'
import { resolveBuilderSubclassAvailability } from '../resolvers/subclass/resolve-builder-subclass-availability'

import { validationIssue } from './issue'
import type { CharacterBuildValidationIssue } from './types'

/** Trusted write-boundary validation for optional `class.subclassId`. */
export function validateSubclassSelection(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): CharacterBuildValidationIssue[] {
  const subclassId = draft.class.subclassId
  if (!subclassId) {
    return []
  }

  if (!isClassProgressionApplicable(draft.class.level) || !draft.class.classId) {
    return [
      validationIssue(
        'subclass_premature',
        characterBuilderValidationMessages.subclassNotAvailableAtLevel(),
        { path: 'class.subclassId', stepId: 'class' },
      ),
    ]
  }

  const catalogIndex = indexCharacterBuildCatalog(context.catalog)
  const subclass = catalogIndex.subclasses.get(subclassId)
  const availability = resolveBuilderSubclassAvailability(draft, context)

  if (!subclass) {
    if (availability?.subclassListLookupFailed) {
      return [
        validationIssue(
          'subclass_catalog_lookup_failed',
          characterBuilderValidationMessages.subclassCatalogLookupFailed(),
          { path: 'class.subclassId', stepId: 'class' },
        ),
      ]
    }
    return [
      validationIssue(
        'subclass_not_in_catalog',
        characterBuilderValidationMessages.subclassNotInCatalog(),
        { path: 'class.subclassId', stepId: 'class' },
      ),
    ]
  }

  if (subclass.classId !== draft.class.classId) {
    return [
      validationIssue(
        'subclass_wrong_parent',
        characterBuilderValidationMessages.subclassWrongParent(),
        { path: 'class.subclassId', stepId: 'class' },
      ),
    ]
  }

  const characterClass = catalogIndex.classes.get(draft.class.classId)
  const unlockLevel = characterClass ? subclassChoiceFeatureLevel(characterClass) : undefined
  if (unlockLevel !== undefined && draft.class.level < unlockLevel) {
    return [
      validationIssue(
        'subclass_premature',
        characterBuilderValidationMessages.subclassNotAvailableAtLevel(),
        { path: 'class.subclassId', stepId: 'class' },
      ),
    ]
  }

  const rulesEnabled = resolveSubclassingRules(context.characterCreationRules.subclasses).enabled
  if (!rulesEnabled) {
    return [
      validationIssue(
        'subclass_choices_disabled',
        characterBuilderValidationMessages.subclassChoicesDisabled(),
        { path: 'class.subclassId', stepId: 'class' },
      ),
    ]
  }

  const isSelectable = availability?.selectableOptions.some((row) => row.id === subclassId)
  if (isSelectable) {
    return []
  }

  const known = catalogIndex.subclasses.has(subclassId)
  const playable = isContentPlayableFor(subclass, context.playActor)
  const eligible = isContentCampaignEligible(subclass)

  if (known && (!playable || !eligible)) {
    return [
      validationIssue(
        'subclass_unavailable',
        characterBuilderValidationMessages.subclassUnavailable(),
        { path: 'class.subclassId', stepId: 'class' },
      ),
    ]
  }

  return [
    validationIssue(
      'subclass_not_in_catalog',
      characterBuilderValidationMessages.subclassNotInCatalog(),
      { path: 'class.subclassId', stepId: 'class' },
    ),
  ]
}
