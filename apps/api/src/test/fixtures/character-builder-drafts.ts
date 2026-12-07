import type { CharacterBuilderDraft } from '@rpg/contracts'

import { minimalLegalStandalonePcDraft } from './legal-pc-draft.lib'

const FIGHTER_CLASS_SKILLS_CHOICE_ID = 'class:srd-cc-5.2.1:fighter:class-skills'

/** Level-1 fighter draft that finalizes against the bundled SRD catalog. */
export function minimalStandalonePcDraft(): CharacterBuilderDraft {
  return minimalLegalStandalonePcDraft()
}

/** Selects one more class skill than the fighter package allows — fails finalSubmit. */
export function illegalPcDraftQuotaViolation(): CharacterBuilderDraft {
  const legal = minimalLegalStandalonePcDraft()
  return {
    ...legal,
    choiceSelections: {
      ...legal.choiceSelections,
      [FIGHTER_CLASS_SKILLS_CHOICE_ID]: [
        'srd-cc-5.2.1:athletics',
        'srd-cc-5.2.1:acrobatics',
        'srd-cc-5.2.1:animal-handling',
      ],
    },
  }
}
