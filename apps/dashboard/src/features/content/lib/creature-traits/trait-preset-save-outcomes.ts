export {
  readMonsterSaveOutcomes as readTraitPresetSaveOutcomes,
  ensureMonsterSaveOutcomeSlots as ensureTraitPresetSaveOutcomeSlots,
  monsterSaveFailureOrSuccessNote as traitPresetSaveFailureOrSuccessNote,
  withMonsterSaveFailureOrSuccessOutcome as withTraitPresetSaveFailureOrSuccessOutcome,
  failureOrSuccessRemovalNeedsConfirm as traitPresetSaveFailureOrSuccessRemovalNeedsConfirm,
} from '../../monsters/lib/actions/save/monster-action-save-outcomes'

export const TRAIT_PRESET_SAVE_PATH = 'save'

export const TRAIT_PRESET_SAVE_OUTCOMES_PATH = `${TRAIT_PRESET_SAVE_PATH}.outcomes`
export const TRAIT_PRESET_SAVE_EFFECTS_PATH = `${TRAIT_PRESET_SAVE_PATH}.effects`
export const TRAIT_PRESET_SAVE_FAILED_EFFECTS_PATH = `${TRAIT_PRESET_SAVE_OUTCOMES_PATH}.0.effects`
export const TRAIT_PRESET_SAVE_SUCCESS_EFFECTS_PATH = `${TRAIT_PRESET_SAVE_OUTCOMES_PATH}.1.effects`
