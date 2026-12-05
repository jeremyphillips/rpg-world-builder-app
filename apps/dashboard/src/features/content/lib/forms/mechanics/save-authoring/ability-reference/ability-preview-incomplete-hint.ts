import type { AbilityPreviewMissing } from '@rpg/contracts'

const ABILITY_PREVIEW_INCOMPLETE_HINTS: Record<AbilityPreviewMissing, string> = {
  'ability-score': 'Set ability scores to preview this value.',
  'proficiency-bonus': 'Set the proficiency bonus to preview this value.',
  'proficiency-choice': 'Choose whether proficiency applies to preview this value.',
}

export function abilityPreviewIncompleteHint(missing: AbilityPreviewMissing): string {
  return ABILITY_PREVIEW_INCOMPLETE_HINTS[missing]
}
