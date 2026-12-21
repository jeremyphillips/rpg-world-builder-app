import { defineMessage } from '../../../../validation/define-message'

import { formatSpellSlotLevelLabel } from './format'

/** Slot and choice progression validation messages (tier 2 domain catalog). */
export const spellcastingProgressionValidationMessages = {
  duplicateSlotLevel: defineMessage<{ level: number }>(
    'validation.spellcastingProgression.duplicateSlotLevel',
    ({ level }) => `Level ${level} appears more than once in the slot progression.`,
  ),
  slotCountDecreased: defineMessage<{
    level: number
    slotLevel: number
    previous: number
    next: number
  }>(
    'validation.spellcastingProgression.slotCountDecreased',
    ({ level, slotLevel, previous, next }) =>
      `Level ${level} · ${formatSpellSlotLevelLabel(slotLevel)} — slot count cannot decrease from ${previous} to ${next}.`,
  ),
  slotLevelDecreased: defineMessage<{ level: number; previous: number; next: number }>(
    'validation.spellcastingProgression.slotLevelDecreased',
    ({ level, previous, next }) =>
      `Level ${level} · pact slot level — slot level cannot decrease from ${formatSpellSlotLevelLabel(previous)} to ${formatSpellSlotLevelLabel(next)}.`,
  ),
  pactSlotCountDecreased: defineMessage<{ level: number; previous: number; next: number }>(
    'validation.spellcastingProgression.pactSlotCountDecreased',
    ({ level, previous, next }) =>
      `Level ${level} · pact slots — slot count cannot decrease from ${previous} to ${next}.`,
  ),
  slotLevelSkipped: defineMessage<{ level: number; slotLevel: number }>(
    'validation.spellcastingProgression.slotLevelSkipped',
    ({ level, slotLevel }) =>
      `Level ${level} · ${formatSpellSlotLevelLabel(slotLevel)} — spell slot levels must unlock in sequence.`,
  ),
  unknownSlotProgression: defineMessage<{ id: string }>(
    'validation.spellcastingProgression.unknownSlotProgression',
    ({ id }) => `Unknown slot progression "${id}".`,
  ),
  hiddenSlotRowRequiresHigherCap: defineMessage<{ level: number }>(
    'validation.spellcastingProgression.hiddenSlotRowRequiresHigherCap',
    ({ level }) =>
      `Level ${level} is outside the current cap. Raise the character level cap under Progression to edit it.`,
  ),
  slotCellInvalidNumber: defineMessage(
    'validation.spellcastingProgression.slotCellInvalidNumber',
    () => 'Enter a whole number of 0 or greater.',
  ),
  pactSlotPairIncomplete: defineMessage(
    'validation.spellcastingProgression.pactSlotPairIncomplete',
    () => 'Enter both slot count and slot level, or set both to 0.',
  ),
  newProgressionRequiresGrant: defineMessage(
    'validation.spellcastingProgression.newProgressionRequiresGrant',
    () => 'Add at least one level with a positive slot grant before saving.',
  ),
  slotProgressionTailNeedsSlots: defineMessage<{
    label: string
    start: number
    cap: number
  }>(
    'validation.spellcastingProgression.slotProgressionTailNeedsSlots',
    ({ label, start, cap }) =>
      `"${label}" needs slots for levels ${start}–${cap}. Edit the table to add them.`,
  ),
  gainRequiresPersistentDestination: defineMessage<{ destination: string }>(
    'validation.spellcastingProgression.gainRequiresPersistentDestination',
    ({ destination }) =>
      `Gain progressions require a persistent destination (got "${destination}").`,
  ),
}
