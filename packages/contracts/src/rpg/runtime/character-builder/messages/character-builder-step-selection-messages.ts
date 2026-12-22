import { defineMessage } from '../../../../validation/define-message'
import { getContentTypeSentenceForm } from '../../../primitives/content/content-type-terms'

/** Cross-step builder option-sheet selection affordances (species, class, …). */
export const characterBuilderStepSelectionMessages = {
  selectSpecies: defineMessage(
    'validation.characterBuilder.stepSelection.selectSpecies',
    () => `Select ${getContentTypeSentenceForm('species')}`,
  ),
  selectClass: defineMessage(
    'validation.characterBuilder.stepSelection.selectClass',
    () => `Select ${getContentTypeSentenceForm('classes')}`,
  ),
  selectSubclass: defineMessage(
    'validation.characterBuilder.stepSelection.selectSubclass',
    () => 'Select subclass',
  ),
  changeClass: defineMessage(
    'validation.characterBuilder.stepSelection.changeClass',
    () => 'Change class',
  ),
  changeSubclass: defineMessage(
    'validation.characterBuilder.stepSelection.changeSubclass',
    () => 'Change subclass',
  ),
  removeSubclass: defineMessage(
    'validation.characterBuilder.stepSelection.removeSubclass',
    () => 'Remove',
  ),
  useClass: defineMessage('validation.characterBuilder.stepSelection.useClass', () => 'Use class'),
  useSubclass: defineMessage(
    'validation.characterBuilder.stepSelection.useSubclass',
    () => 'Use subclass',
  ),
  useSubclassAndContinue: defineMessage(
    'validation.characterBuilder.stepSelection.useSubclassAndContinue',
    () => 'Use subclass and continue',
  ),
  pendingBadge: defineMessage(
    'validation.characterBuilder.stepSelection.pendingBadge',
    () => 'Pending',
  ),
  exploreSubclasses: defineMessage(
    'validation.characterBuilder.stepSelection.exploreSubclasses',
    () => 'Explore subclasses',
  ),
  subclassOptionalHeading: defineMessage(
    'validation.characterBuilder.stepSelection.subclassOptionalHeading',
    () => 'Subclass (optional)',
  ),
  subclassAvailableAtLevel: defineMessage<{ level: number }>(
    'validation.characterBuilder.stepSelection.subclassAvailableAtLevel',
    ({ level }) => `Available at level ${level}`,
  ),
  subclassNoVisibleOptions: defineMessage(
    'validation.characterBuilder.stepSelection.subclassNoVisibleOptions',
    () => 'No subclasses are available for this class.',
  ),
  subclassListLookupFailed: defineMessage<{ className: string }>(
    'validation.characterBuilder.stepSelection.subclassListLookupFailed',
    ({ className }) => `Could not load subclasses for ${className}.`,
  ),
  selectedBadge: defineMessage(
    'validation.characterBuilder.stepSelection.selectedBadge',
    () => 'Selected',
  ),
} as const
