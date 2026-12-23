import { defineMessage } from '../../../../validation/define-message'
import { getSpeciesHeritageSentenceForm } from '../../../vocab/species/heritage'

/** `Choose either {optionA} or {optionB}.` — local until a second domain needs it. */
const exclusiveEitherCopy = (optionA: string, optionB: string) =>
  `Choose either ${optionA} or ${optionB}.`

// ---------------------------------------------------------------------------
// Character validation messages (tier 2 domain catalog).
// Rules describing valid character data — reusable across builder, sheet,
// level-up, import, and runtime validation. Surface-specific workflow copy
// belongs in future characterBuilder / characterSheetForm / characterLevelUp
// catalogs (see docs/validation-messages.md).
// ---------------------------------------------------------------------------

export const characterValidationMessages = {
  duplicateClass: defineMessage(
    'validation.character.duplicateClass',
    () => 'A character cannot include the same class more than once.',
  ),
  toolProficiencyExclusiveTarget: defineMessage(
    'validation.character.toolProficiencyExclusiveTarget',
    () => exclusiveEitherCopy('a tool', 'a tool category'),
  ),
  weaponProficiencyExclusiveTarget: defineMessage(
    'validation.character.weaponProficiencyExclusiveTarget',
    () => exclusiveEitherCopy('a weapon', 'a weapon category'),
  ),
  selectionSourceIdRequired: defineMessage(
    'validation.character.selectionSourceIdRequired',
    () => 'Choose a source, or set the source kind to manual.',
  ),
  grantDerivedSourceKind: defineMessage('validation.character.grantDerivedSourceKind', () => {
    const heritage = getSpeciesHeritageSentenceForm(1)
    return `Grant-derived sources must come from a species trait, ${heritage} option, class feature, or subclass feature.`
  }),
  grantDerivedGrantIdRequired: defineMessage(
    'validation.character.grantDerivedGrantIdRequired',
    () => 'Grant-derived sources require the owning trait or feature id.',
  ),
  grantDerivedGrantRowIdRequired: defineMessage(
    'validation.character.grantDerivedGrantRowIdRequired',
    () => 'Grant-derived sources require a grant row id.',
  ),
}
