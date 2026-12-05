import { getContentTypeItemLabel } from '@/features/content/lib/content-type-labels'

export const MONSTER_SHAPE_SHIFTING_HEADING = 'Shape-shifting'
export const MONSTER_SHAPE_SHIFTING_DESCRIPTION =
  "Define the creature's forms and identify its true form."
export const MONSTER_DEFINED_FORMS_LIST_HEADING = 'Defined forms'
export const MONSTER_TRUE_FORM_HEADING = 'True form'
export const MONSTER_TRUE_FORM_KIND_PROFILE_LABEL = 'Creature profile'
export const MONSTER_TRUE_FORM_KIND_DEFINED_LABEL = 'Defined form'
export const MONSTER_TRUE_FORM_SELECT_LABEL = 'Select form'
export const MONSTER_TRUE_FORM_SELECT_PLACEHOLDER = 'Select a form'
export const MONSTER_TRUE_FORM_SELECT_HINT =
  "The selected form uses the creature's base statistics."
/** Shown on the true-form kind radio when Creature profile is selected. */
export const MONSTER_TRUE_FORM_PROFILE_HINT =
  "Uses the creature's main statistics as its true form."
/** Shown on the true-form kind radio when Defined form is selected and the list is empty. */
export const MONSTER_TRUE_FORM_DEFINED_EMPTY_HINT =
  'Add a form below to designate it as the true form.'
export const MONSTER_FORMS_ADD_LABEL = 'Add forms'
export const MONSTER_FORMS_ADD_FORM_LABEL = 'Add form'
export const MONSTER_FORMS_REMOVE_LABEL = 'Remove forms'
export const MONSTER_FORMS_REMOVE_HEADLINE = 'Remove forms?'
export const MONSTER_FORMS_REMOVE_CONFIRM_LABEL = 'Remove forms'
export const MONSTER_FORMS_CANCEL_LABEL = 'Cancel'
export const MONSTER_FORM_ITEM_NOUN_LABEL = 'Form'
export const MONSTER_FORM_ITEM_NOUN_PLURAL = 'forms'
export const MONSTER_FORM_NAME_LABEL = 'Form name'
export const MONSTER_FORM_NOTES_LABEL = 'Notes'
export const MONSTER_FORM_NOTES_HINT = 'Completes the sentence: While in this form, …'
export const MONSTER_SHAPE_SHIFT_EQUIPMENT_LABEL = getContentTypeItemLabel('equipment')
export const MONSTER_SHAPE_SHIFT_PREREQUISITE_LABEL = 'Prerequisite'
export const MONSTER_SHAPE_SHIFT_PREREQUISITE_HINT =
  'Completes the sentence: If …, it shape-shifts.'
export const MONSTER_SHAPE_SHIFT_DESTINATIONS_LABEL = 'Destinations'
export const MONSTER_FORM_USE_BASE_MOVEMENT_LABEL = 'Use base movement'
export const MONSTER_FORM_USE_BASE_SIZES_LABEL = 'Use base sizes'
export const MONSTER_FORM_SPEECH_LABEL = "Can't speak in this form"
export const MONSTER_FORM_DIFFERENCES_LABEL = 'Show form differences in'
export const MONSTER_FORM_DIFFERENCES_FALLBACK_NOTE =
  'Shown in Speed and Languages rows: there is no Shape-Shift action'
export const MONSTER_FORM_AVAILABILITY_LABEL = 'Available in'
export const MONSTER_FORM_AVAILABILITY_ALL = 'All forms'
export const MONSTER_FORM_AVAILABILITY_SELECTED = 'Selected forms'
export const MONSTER_FORM_AVAILABILITY_FORMS_LABEL = 'Select forms'
const MONSTER_FORM_AVAILABILITY_ALL_HINT = 'Includes forms added later.'
const MONSTER_FORM_AVAILABILITY_SELECTED_HINT =
  "Choose forms below. New forms won't be included automatically."

export type MonsterFormAvailabilityRowKind = 'action' | 'trait'
export type MonsterFormAvailabilityHintPhase = 'intro' | 'all' | 'selected'

export function monsterFormAvailabilityRowKind(namePrefix: string): MonsterFormAvailabilityRowKind {
  return namePrefix.startsWith('traits.') ? 'trait' : 'action'
}

function monsterFormAvailabilityIntroHint(rowKind: MonsterFormAvailabilityRowKind): string {
  return `Choose which forms can use this ${rowKind}.`
}

export function monsterFormAvailabilityHintPhase(
  restrictionKeyPresent: boolean,
  availabilityEngaged: boolean,
): MonsterFormAvailabilityHintPhase {
  if (restrictionKeyPresent) return 'selected'
  if (!availabilityEngaged) return 'intro'
  return 'all'
}

export function resolveMonsterFormAvailabilityHint(
  phase: MonsterFormAvailabilityHintPhase,
  rowKind: MonsterFormAvailabilityRowKind,
): {
  hint: string
  hintPosition: 'below-label' | 'below-control'
} {
  switch (phase) {
    case 'intro':
      return {
        hint: monsterFormAvailabilityIntroHint(rowKind),
        hintPosition: 'below-label',
      }
    case 'all':
      return {
        hint: MONSTER_FORM_AVAILABILITY_ALL_HINT,
        hintPosition: 'below-control',
      }
    case 'selected':
      return {
        hint: MONSTER_FORM_AVAILABILITY_SELECTED_HINT,
        hintPosition: 'below-control',
      }
  }
}
export { formatMonsterMissingFormLabel } from '@rpg/contracts'
