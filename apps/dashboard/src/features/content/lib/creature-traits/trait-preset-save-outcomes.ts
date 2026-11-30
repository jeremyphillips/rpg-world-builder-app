export {
  readSavingThrowOutcomes as readTraitPresetSaveOutcomes,
  ensureSavingThrowOutcomeSlots as ensureTraitPresetSaveOutcomeSlots,
  savingThrowFailureOrSuccessNote as traitPresetSaveFailureOrSuccessNote,
  withSavingThrowFailureOrSuccessOutcome as withTraitPresetSaveFailureOrSuccessOutcome,
  failureOrSuccessRemovalNeedsConfirm as traitPresetSaveFailureOrSuccessRemovalNeedsConfirm,
} from '../forms/mechanics/saving-throw-outcomes'

export const TRAIT_PRESET_SAVE_PATH = 'save'

export const TRAIT_PRESET_SAVE_OUTCOMES_PATH = `${TRAIT_PRESET_SAVE_PATH}.outcomes`
export const TRAIT_PRESET_SAVE_EFFECTS_PATH = `${TRAIT_PRESET_SAVE_PATH}.effects`
export const TRAIT_PRESET_SAVE_FAILED_EFFECTS_PATH = `${TRAIT_PRESET_SAVE_OUTCOMES_PATH}.0.effects`
export const TRAIT_PRESET_SAVE_SUCCESS_EFFECTS_PATH = `${TRAIT_PRESET_SAVE_OUTCOMES_PATH}.1.effects`
export const TRAIT_PRESET_SAVE_REPEAT_PATH = `${TRAIT_PRESET_SAVE_OUTCOMES_PATH}.0.repeatSave`
export const TRAIT_PRESET_SAVE_SECOND_FAILURE_EFFECTS_PATH = `${TRAIT_PRESET_SAVE_REPEAT_PATH}.secondFailure.effects`
