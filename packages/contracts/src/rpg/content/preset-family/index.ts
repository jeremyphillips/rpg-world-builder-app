export { AcquisitionSelection, isAcquisitionSelection } from './acquisition-selection'
export {
  buildPresetFamilyHandle,
  CUSTOM_CONFIGURATION_LABEL,
  createMechanicalDefinition,
} from './define-family'
export {
  getRegisteredFlatPresetSelection,
  getRegisteredPresetFamilyHandle,
} from './preset-family-handle'
export {
  getFlatRecognizedPreset,
  getPresetFamily,
  getRegisteredDefinitionLabel,
  getRegisteredMechanicalDefinition,
  isRegisteredFamily,
  isRegisteredFlatPreset,
  listPresetFamilies,
  listRegisteredDefinitions,
  registerMechanicalDefinition,
  type CreatureTraitTemplateHost,
  type ListRegisteredDefinitionsFilter,
  type MechanicalDefinitionNamespace,
  type RegisteredDefinitionKey,
  type RegisteredMechanicalDefinition,
  type RegisterMechanicalDefinitionInput,
  type StoredMechanicalIdentityFields,
} from './mechanical-definition-registry'
export {
  readRegisteredIdentity,
  type RegisteredIdentityResolution,
} from './read-registered-identity'
export type {
  DefineFamilyInput,
  MechanicalDefinitionWithFamilies,
  PresetFamilyHandle,
} from './define-family'
export {
  parseDraftConfigForRegistration,
  parsePublishConfigForRegistration,
} from './strict-registration-parse'
export {
  MONSTER_TRAIT_FAMILY_BY_DEFINITION_ID,
  MONSTER_TRAIT_FAMILY_DEFINITION_IDS,
  MONSTER_TRAIT_FAMILY_PRESET_IDS,
  amphibiousnessFamily,
  damageAbsorptionFamily,
  damageAuraFamily,
  deathBurstFamily,
  elementalFormFamily,
  flexibleFormFamily,
  grappleDamageFamily,
} from '../creature/monster-trait-preset-family-registrations'
