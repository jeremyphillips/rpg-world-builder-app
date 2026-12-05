import { defineMessage } from '../../../../validation/define-message'

/** User-visible copy when a graph-owned draft change cannot be applied. */
export const characterBuilderGraphChangeMessages = {
  reconciliationFailedTitle: defineMessage(
    'validation.characterBuilder.graphChange.reconciliationFailedTitle',
    () => 'Change could not be applied',
  ),
  reconciliationFailedDescription: defineMessage(
    'validation.characterBuilder.graphChange.reconciliationFailedDescription',
    () =>
      'Your character selections were not updated. Try a different choice or adjust related selections first.',
  ),
  resolutionUnavailableTitle: defineMessage(
    'validation.characterBuilder.graphChange.resolutionUnavailableTitle',
    () => 'Character rules unavailable',
  ),
  resolutionUnavailableDescription: defineMessage(
    'validation.characterBuilder.graphChange.resolutionUnavailableDescription',
    () => 'Builder rules could not be resolved right now. Your selections were not changed.',
  ),
}
