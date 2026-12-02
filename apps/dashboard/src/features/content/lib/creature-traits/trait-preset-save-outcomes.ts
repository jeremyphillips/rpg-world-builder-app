import { envelopeSaveAuthoringPaths } from '@rpg/contracts'

export {
  readSavingThrowOutcomes as readTraitPresetSaveOutcomes,
  ensureSavingThrowOutcomeSlots as ensureTraitPresetSaveOutcomeSlots,
  savingThrowFailureOrSuccessNote as traitPresetSaveFailureOrSuccessNote,
  withSavingThrowFailureOrSuccessOutcome as withTraitPresetSaveFailureOrSuccessOutcome,
  failureOrSuccessRemovalNeedsConfirm as traitPresetSaveFailureOrSuccessRemovalNeedsConfirm,
} from '../forms/mechanics/saving-throw-outcomes'

const presetSavePaths = envelopeSaveAuthoringPaths('')

/** Row-relative preset paths (trait row prefix applied by callers). */
export const TRAIT_PRESET_RESOLUTION_PATH = presetSavePaths.fieldRoot
export const TRAIT_PRESET_RESOLUTION_OUTCOMES_PATH = presetSavePaths.outcomesPath
export const TRAIT_PRESET_RESOLUTION_EFFECTS_PATH = presetSavePaths.effectsPath
export const TRAIT_PRESET_RESOLUTION_FAILED_EFFECTS_PATH = presetSavePaths.failedEffectsPath
export const TRAIT_PRESET_RESOLUTION_SUCCESS_EFFECTS_PATH = presetSavePaths.successEffectsPath
export const TRAIT_PRESET_RESOLUTION_REPEAT_PATH = presetSavePaths.repeatPath
export const TRAIT_PRESET_RESOLUTION_SECOND_FAILURE_EFFECTS_PATH =
  presetSavePaths.secondFailureEffectsPath
