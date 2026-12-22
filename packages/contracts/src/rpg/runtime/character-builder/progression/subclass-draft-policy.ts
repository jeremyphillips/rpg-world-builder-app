import { subclassChoiceFeatureLevel } from '../../../content/classes/class'
import { indexCharacterBuildCatalog, type CharacterBuildContext } from '../context'
import type { CharacterBuilderDraft } from '../draft/draft'
import { isClassProgressionApplicable } from './character-level-policy'

/** Clears draft subclass identity when class progression or unlock level no longer allows it. */
export function clearSubclassIdWhenNotApplicable(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): CharacterBuilderDraft {
  const subclassId = draft.class.subclassId
  if (!subclassId) {
    return draft
  }

  if (!isClassProgressionApplicable(draft.class.level) || !draft.class.classId) {
    const { subclassId: _removed, ...classWithoutSubclass } = draft.class
    return { ...draft, class: classWithoutSubclass }
  }

  const characterClass = indexCharacterBuildCatalog(context.catalog).classes.get(
    draft.class.classId,
  )
  if (!characterClass) {
    return draft
  }

  const unlockLevel = subclassChoiceFeatureLevel(characterClass)
  if (unlockLevel !== undefined && draft.class.level < unlockLevel) {
    const { subclassId: _removed, ...classWithoutSubclass } = draft.class
    return { ...draft, class: classWithoutSubclass }
  }

  return draft
}
