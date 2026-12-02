import { loadMechanicalRegistry } from '../mechanical-definition-registrations'

loadMechanicalRegistry()

export { resolveAuthoredName } from './resolve-authored-name'
export {
  resolveAuthoredDisplayName,
  resolveAuthoredOverrideDisplayName,
  resolveLabeledDefinitionDisplayName,
  publishAllowsIdentity,
} from './resolve-definition-display-name'
export {
  resolveActionDisplayName,
  resolveActionNameAuthority,
  type ActionDisplayNameSubject,
  type ResolveActionDisplayNameInput,
} from './resolve-action-display-name'
export {
  resolveCreatureTraitAssignmentDisplayName,
  resolveTraitDisplayName,
  type TraitAssignmentDisplayInput,
  type MonsterPresetTraitAssignment,
} from './resolve-trait-display-name'
export {
  listRegisteredDefinitions,
  getRegisteredMechanicalDefinition,
  type ListRegisteredDefinitionsFilter,
  type MechanicalDefinitionNamespace,
  type RegisteredMechanicalDefinition,
} from '../preset-family/mechanical-definition-registry'
export {
  readRegisteredIdentity,
  type RegisteredIdentityResolution,
} from '../preset-family/read-registered-identity'
export {
  contentRowUnnamedTitle,
  projectContentRowDisplayTitle,
  type ProjectContentRowDisplayTitleInput,
} from './project-content-row-display-title'
