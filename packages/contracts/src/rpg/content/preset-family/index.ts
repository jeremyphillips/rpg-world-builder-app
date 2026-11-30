export { AcquisitionSelection, isAcquisitionSelection } from './acquisition-selection'
export { CUSTOM_CONFIGURATION_LABEL, createMechanicalDefinition } from './define-family'
export {
  getRegisteredDefinitionLabel,
  getRegisteredMechanicalDefinition,
  listRegisteredDefinitions,
  registerMechanicalDefinition,
  type CreatureTraitTemplateHost,
  type ListRegisteredDefinitionsFilter,
  type MechanicalDefinitionNamespace,
  type RegisteredDefinitionKey,
  type RegisteredMechanicalDefinition,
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
  getFlatRecognizedPreset,
  getPresetFamily,
  isRegisteredFamily,
  isRegisteredFlatPreset,
  listPresetFamilies,
} from './preset-family-registry'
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
