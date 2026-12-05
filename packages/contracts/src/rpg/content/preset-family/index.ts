export { AcquisitionSelection, isAcquisitionSelection } from './acquisition-selection'
export { CUSTOM_CONFIGURATION_LABEL } from './define-family'
export {
  getRegisteredFlatPresetSelection,
  getRegisteredPresetFamilyHandle,
  getRegisteredPresetFamilyRegistration,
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
  listRegisteredFamilyPresetIds,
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
  parseDraftConfigForRegistration,
  parsePublishConfigForRegistration,
} from './strict-registration-parse'
export {
  amphibiousnessFamily,
  damageAbsorptionFamily,
  damageAuraFamily,
  deathBurstFamily,
  elementalFormFamily,
  flexibleFormFamily,
  grappleDamageFamily,
} from '../creature/registrations/monster-trait-preset-family-registrations'
