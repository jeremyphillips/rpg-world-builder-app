import { defineMessage } from '../../../../validation/define-message'
import { getContentTypeSentenceForm } from '../../../primitives/content/content-type-terms'
import {
  getClassSubclassOptionalHeading,
  getClassSubclassSentenceForm,
} from '../../../vocab/class/subclass'

/** Cross-step builder option-sheet selection affordances (species, class, …). */
export const characterBuilderStepSelectionMessages = {
  details: defineMessage('validation.characterBuilder.stepSelection.details', () => 'Details'),
  select: defineMessage('validation.characterBuilder.stepSelection.select', () => 'Select'),
  retry: defineMessage('validation.characterBuilder.stepSelection.retry', () => 'Retry'),
  detailsForName: defineMessage<{ name: string }>(
    'validation.characterBuilder.stepSelection.detailsForName',
    ({ name }) => `Details for ${name}`,
  ),
  selectForName: defineMessage<{ name: string }>(
    'validation.characterBuilder.stepSelection.selectForName',
    ({ name }) => `Select ${name}`,
  ),
  nameSelectedAnnouncement: defineMessage<{ name: string }>(
    'validation.characterBuilder.stepSelection.nameSelectedAnnouncement',
    ({ name }) => `${name} selected.`,
  ),
  selectionRemovedAnnouncement: defineMessage(
    'validation.characterBuilder.stepSelection.selectionRemovedAnnouncement',
    () => 'Selection removed.',
  ),
  selectionFallbackName: defineMessage(
    'validation.characterBuilder.stepSelection.selectionFallbackName',
    () => 'Selection',
  ),
  exploreSubclassesSectionTitle: defineMessage(
    'validation.characterBuilder.stepSelection.exploreSubclassesSectionTitle',
    () => getClassSubclassSentenceForm(2).replace(/^./, (c) => c.toUpperCase()),
  ),
  childSelectedUnavailable: defineMessage<{ kind: string }>(
    'validation.characterBuilder.stepSelection.childSelectedUnavailable',
    ({ kind }) => `Your selected ${kind} is no longer available.`,
  ),
  childRemoveOrChooseAnother: defineMessage(
    'validation.characterBuilder.stepSelection.childRemoveOrChooseAnother',
    () => 'Remove it or choose another option.',
  ),
  childRemoveToContinue: defineMessage(
    'validation.characterBuilder.stepSelection.childRemoveToContinue',
    () => 'Remove it to continue.',
  ),
  childVerifyFailed: defineMessage<{ kind: string }>(
    'validation.characterBuilder.stepSelection.childVerifyFailed',
    ({ kind }) => `We couldn't verify your ${kind}. Try again or remove it to continue.`,
  ),
  choiceForGroupUnavailable: defineMessage<{ group: string }>(
    'validation.characterBuilder.stepSelection.choiceForGroupUnavailable',
    ({ group }) => `Your choice for ${group} is no longer available.`,
  ),
  choiceForGroupVerifyFailed: defineMessage<{ group: string }>(
    'validation.characterBuilder.stepSelection.choiceForGroupVerifyFailed',
    ({ group }) => `We couldn't verify your choice for ${group}.`,
  ),
  removeDirect: defineMessage(
    'validation.characterBuilder.stepSelection.removeDirect',
    () => 'Remove',
  ),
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
    () => `Select ${getClassSubclassSentenceForm(1)}`,
  ),
  changeClass: defineMessage(
    'validation.characterBuilder.stepSelection.changeClass',
    () => `Change ${getContentTypeSentenceForm('classes')}`,
  ),
  changeSpecies: defineMessage(
    'validation.characterBuilder.stepSelection.changeSpecies',
    () => `Change ${getContentTypeSentenceForm('species')}`,
  ),
  changeSubclass: defineMessage(
    'validation.characterBuilder.stepSelection.changeSubclass',
    () => `Change ${getClassSubclassSentenceForm(1)}`,
  ),
  availableClasses: defineMessage(
    'validation.characterBuilder.stepSelection.availableClasses',
    () => `Available ${getContentTypeSentenceForm('classes', 2)}`,
  ),
  availableSpecies: defineMessage(
    'validation.characterBuilder.stepSelection.availableSpecies',
    () => `Available ${getContentTypeSentenceForm('species', 2)}`,
  ),
  emptyClasses: defineMessage(
    'validation.characterBuilder.stepSelection.emptyClasses',
    () => `No ${getContentTypeSentenceForm('classes', 2)} are available.`,
  ),
  emptySpecies: defineMessage(
    'validation.characterBuilder.stepSelection.emptySpecies',
    () => `No ${getContentTypeSentenceForm('species', 2)} are available.`,
  ),
  cancelComparison: defineMessage(
    'validation.characterBuilder.stepSelection.cancelComparison',
    () => 'Cancel',
  ),
  moreActionsFor: defineMessage<{ name: string }>(
    'validation.characterBuilder.stepSelection.moreActionsFor',
    ({ name }) => `More actions for ${name}`,
  ),
  staleOptionsChanged: defineMessage(
    'validation.characterBuilder.stepSelection.staleOptionsChanged',
    () => 'Your options changed. Review your selection and try again.',
  ),
  selectChildWithAction: defineMessage<{ action: string }>(
    'validation.characterBuilder.stepSelection.selectChildWithAction',
    ({ action }) => `Select ${action}`,
  ),
  changeChildWithAction: defineMessage<{ action: string }>(
    'validation.characterBuilder.stepSelection.changeChildWithAction',
    ({ action }) => `Change ${action}`,
  ),
  removeChildWithAction: defineMessage<{ action: string }>(
    'validation.characterBuilder.stepSelection.removeChildWithAction',
    ({ action }) => `Remove ${action}`,
  ),
  childOptionalHeading: defineMessage<{ label: string }>(
    'validation.characterBuilder.stepSelection.childOptionalHeading',
    ({ label }) => `${label} (optional)`,
  ),
  loadingChildOptionsFor: defineMessage<{ action: string; parent?: string }>(
    'validation.characterBuilder.stepSelection.loadingChildOptionsFor',
    ({ action, parent }) =>
      parent ? `Loading ${action} options for ${parent}…` : `Loading ${action} options…`,
  ),
  childListLookupFailedFor: defineMessage<{ action: string; parent?: string }>(
    'validation.characterBuilder.stepSelection.childListLookupFailedFor',
    ({ action, parent }) =>
      parent
        ? `Could not load ${action} options for ${parent}.`
        : `Could not load ${action} options.`,
  ),
  exploreSubclasses: defineMessage(
    'validation.characterBuilder.stepSelection.exploreSubclasses',
    () => `Explore ${getClassSubclassSentenceForm(2)}`,
  ),
  backToSubclasses: defineMessage(
    'validation.characterBuilder.stepSelection.backToSubclasses',
    () => `Back to ${getClassSubclassSentenceForm(2)}`,
  ),
  subclassOptionalHeading: defineMessage(
    'validation.characterBuilder.stepSelection.subclassOptionalHeading',
    () => getClassSubclassOptionalHeading(),
  ),
  subclassAvailableAtLevel: defineMessage<{ level: number }>(
    'validation.characterBuilder.stepSelection.subclassAvailableAtLevel',
    ({ level }) => `Available at level ${level}`,
  ),
  subclassNoVisibleOptions: defineMessage(
    'validation.characterBuilder.stepSelection.subclassNoVisibleOptions',
    () => `No ${getClassSubclassSentenceForm(2)} are available for this class.`,
  ),
  subclassListLookupFailed: defineMessage<{ className: string }>(
    'validation.characterBuilder.stepSelection.subclassListLookupFailed',
    ({ className }) => `Could not load ${getClassSubclassSentenceForm(2)} for ${className}.`,
  ),
  selectedBadge: defineMessage(
    'validation.characterBuilder.stepSelection.selectedBadge',
    () => 'Selected',
  ),
} as const
