import { getSaveMethodDcSourceKindLabel } from '@rpg/contracts'

/** Shared field labels for optional saving-throw groups and monster save-kind editors. */

export const SAVING_THROW_SECTION_LEGEND = 'Saving throw'

export const SAVING_THROW_ADD_LABEL = 'Add saving throw'
export const SAVING_THROW_REMOVE_LABEL = 'Remove saving throw'
export const SAVING_THROW_SUCCESS_ADD_LABEL = 'Add success'
export const SAVING_THROW_CONFIGURATION_LEGEND = 'Save configuration'
export const SAVING_THROW_ABILITY_LABEL = 'Target ability'
export const SAVING_THROW_FIXED_DC_LABEL = 'Save DC'
export const SAVING_THROW_DC_SOURCE_LABEL = 'DC source'
export const SAVING_THROW_DC_ABILITY_LABEL = 'Ability'
export const SAVING_THROW_ABILITY_HINT = 'The ability the target uses for the save.'
export const SAVING_THROW_SPELLCASTING_HINT = 'Ability used to calculate the DC.'
/** Legacy copy for docs referencing referenced spellcasting profiles. */
export const SAVING_THROW_DC_SOURCE_ABILITY_OPTION_LABEL = getSaveMethodDcSourceKindLabel('ability')

export const SAVING_THROW_TARGETS_HINT = 'Who makes the save, including range or timing.'
export const SAVING_THROW_TARGETS_PLACEHOLDER = 'each creature in a 20-foot Emanation'
export const SAVING_THROW_FAILURE_PLACEHOLDER = '31 (9d6) Necrotic damage'
export const SAVING_THROW_SUCCESS_PLACEHOLDER = 'Half damage'
