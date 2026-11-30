import type { CreatureTraitTemplateHost } from '../creature/traits/templates'
import type { AcquisitionSelection } from './acquisition-selection'
import type { DefinitionFamilySchemas } from './preset-family-types'

export type MechanicalDefinitionNamespace = 'creature-trait' | 'monster-action'

export type { CreatureTraitTemplateHost }

export type RegisteredMechanicalDefinition = {
  readonly namespace: MechanicalDefinitionNamespace
  readonly definitionId: string
  readonly label: string
  readonly schemas: DefinitionFamilySchemas
  readonly acquisitionTarget: AcquisitionSelection['payload']['target']
  readonly hosts: readonly CreatureTraitTemplateHost[]
}

const registryKey = (namespace: MechanicalDefinitionNamespace, definitionId: string): string =>
  `${namespace}:${definitionId}`

const REGISTERED_DEFINITIONS = new Map<string, RegisteredMechanicalDefinition>()

export function registerMechanicalDefinition(definition: RegisteredMechanicalDefinition): void {
  const key = registryKey(definition.namespace, definition.definitionId)
  if (REGISTERED_DEFINITIONS.has(key)) {
    throw new Error(
      `Duplicate mechanical definition "${definition.definitionId}" in namespace "${definition.namespace}".`,
    )
  }
  REGISTERED_DEFINITIONS.set(key, definition)
}

export function getRegisteredMechanicalDefinition(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
): RegisteredMechanicalDefinition | undefined {
  return REGISTERED_DEFINITIONS.get(registryKey(namespace, definitionId))
}

export function getRegisteredDefinitionLabel(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
): string | undefined {
  return getRegisteredMechanicalDefinition(namespace, definitionId)?.label
}

export type ListRegisteredDefinitionsFilter = {
  namespace: MechanicalDefinitionNamespace
  host?: CreatureTraitTemplateHost
}

export function listRegisteredDefinitions(
  filter: ListRegisteredDefinitionsFilter,
): readonly RegisteredMechanicalDefinition[] {
  const rows: RegisteredMechanicalDefinition[] = []
  for (const definition of REGISTERED_DEFINITIONS.values()) {
    if (definition.namespace !== filter.namespace) continue
    if (filter.host && !definition.hosts.includes(filter.host)) continue
    rows.push(definition)
  }
  return rows.sort((left, right) => left.label.localeCompare(right.label))
}

export type RegisteredDefinitionKey = {
  namespace: MechanicalDefinitionNamespace
  definitionId: string
}

export type StoredMechanicalIdentityFields = {
  familyId?: string
  recognizedPresetId?: string
}
