export {
  readSavingThrowOutcomes as readTraitPresetSaveOutcomes,
  ensureSavingThrowOutcomeSlots as ensureTraitPresetSaveOutcomeSlots,
  savingThrowFailureOrSuccessNote as traitPresetSaveFailureOrSuccessNote,
  withSavingThrowFailureOrSuccessOutcome as withTraitPresetSaveFailureOrSuccessOutcome,
  failureOrSuccessRemovalNeedsConfirm as traitPresetSaveFailureOrSuccessRemovalNeedsConfirm,
} from '../forms/mechanics/saving-throw-outcomes'

export const TRAIT_PRESET_RESOLUTION_PATH = 'resolution'

export const TRAIT_PRESET_RESOLUTION_OUTCOMES_PATH = `${TRAIT_PRESET_RESOLUTION_PATH}.outcomes`
export const TRAIT_PRESET_RESOLUTION_EFFECTS_PATH = `${TRAIT_PRESET_RESOLUTION_PATH}.effects`
export const TRAIT_PRESET_RESOLUTION_FAILED_EFFECTS_PATH = `${TRAIT_PRESET_RESOLUTION_OUTCOMES_PATH}.0.effects`
export const TRAIT_PRESET_RESOLUTION_SUCCESS_EFFECTS_PATH = `${TRAIT_PRESET_RESOLUTION_OUTCOMES_PATH}.1.effects`
export const TRAIT_PRESET_RESOLUTION_REPEAT_PATH = `${TRAIT_PRESET_RESOLUTION_OUTCOMES_PATH}.0.repeatSave`
export const TRAIT_PRESET_RESOLUTION_SECOND_FAILURE_EFFECTS_PATH = `${TRAIT_PRESET_RESOLUTION_REPEAT_PATH}.secondFailure.effects`
