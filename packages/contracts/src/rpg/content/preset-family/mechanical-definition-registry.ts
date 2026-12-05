import type { CreatureTraitTemplateHost } from '../creature/traits/templates'
import type { AcquisitionSelection } from './acquisition-selection'
import type {
  DefinitionFamilySchemas,
  FlatRecognizedPresetRegistration,
  PresetFamilyRegistration,
} from './preset-family-types'

export type MechanicalDefinitionNamespace = 'creature-trait' | 'monster-action'

export type { CreatureTraitTemplateHost }

export type RegisteredMechanicalDefinition = {
  readonly namespace: MechanicalDefinitionNamespace
  readonly definitionId: string
  readonly label: string
  readonly schemas: DefinitionFamilySchemas | undefined
  readonly acquisitionTarget: AcquisitionSelection['payload']['target']
  readonly hosts: readonly CreatureTraitTemplateHost[]
  readonly families: ReadonlyMap<string, PresetFamilyRegistration>
  readonly flatPresets: ReadonlyMap<string, FlatRecognizedPresetRegistration>
}

type RegisterMechanicalDefinitionInput = {
  readonly namespace: MechanicalDefinitionNamespace
  readonly definitionId: string
  readonly label: string
  readonly schemas: DefinitionFamilySchemas | undefined
  readonly acquisitionTarget: AcquisitionSelection['payload']['target']
  readonly hosts: readonly CreatureTraitTemplateHost[]
}

const registryKey = (namespace: MechanicalDefinitionNamespace, definitionId: string): string =>
  `${namespace}:${definitionId}`

type MutableRegisteredMechanicalDefinition = RegisterMechanicalDefinitionInput & {
  families: Map<string, PresetFamilyRegistration>
  flatPresets: Map<string, FlatRecognizedPresetRegistration>
}

const REGISTERED_DEFINITIONS = new Map<string, MutableRegisteredMechanicalDefinition>()

function toRegisteredDefinition(
  definition: MutableRegisteredMechanicalDefinition,
): RegisteredMechanicalDefinition {
  return Object.freeze({
    namespace: definition.namespace,
    definitionId: definition.definitionId,
    label: definition.label,
    schemas: definition.schemas,
    acquisitionTarget: definition.acquisitionTarget,
    hosts: definition.hosts,
    families: new Map(definition.families),
    flatPresets: new Map(definition.flatPresets),
  })
}

export function registerMechanicalDefinition(definition: RegisterMechanicalDefinitionInput): void {
  const key = registryKey(definition.namespace, definition.definitionId)
  if (REGISTERED_DEFINITIONS.has(key)) {
    throw new Error(
      `Duplicate mechanical definition "${definition.definitionId}" in namespace "${definition.namespace}".`,
    )
  }
  REGISTERED_DEFINITIONS.set(key, {
    ...definition,
    hosts: Object.freeze([...definition.hosts]),
    acquisitionTarget: Object.freeze({ ...definition.acquisitionTarget }),
    schemas: definition.schemas && Object.freeze({ ...definition.schemas }),
    families: new Map(),
    flatPresets: new Map(),
  })
}

export function registerPresetFamily(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
  family: PresetFamilyRegistration,
): void {
  const definition = REGISTERED_DEFINITIONS.get(registryKey(namespace, definitionId))
  if (!definition) {
    throw new Error(
      `Cannot register family "${family.id}": unknown definition "${definitionId}" in namespace "${namespace}".`,
    )
  }
  if (definition.families.has(family.id)) {
    throw new Error(`Duplicate family id "${family.id}" on definition "${definitionId}".`)
  }
  definition.families.set(family.id, family)
}

export function registerFlatPreset(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
  preset: FlatRecognizedPresetRegistration,
): void {
  const definition = REGISTERED_DEFINITIONS.get(registryKey(namespace, definitionId))
  if (!definition) {
    throw new Error(
      `Cannot register flat preset "${preset.id}": unknown definition "${definitionId}" in namespace "${namespace}".`,
    )
  }
  if (definition.flatPresets.has(preset.id)) {
    throw new Error(`Duplicate flat preset id "${preset.id}" on definition "${definitionId}".`)
  }
  definition.flatPresets.set(preset.id, preset)
}

export function getRegisteredMechanicalDefinition(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
): RegisteredMechanicalDefinition | undefined {
  const definition = REGISTERED_DEFINITIONS.get(registryKey(namespace, definitionId))
  return definition ? toRegisteredDefinition(definition) : undefined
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
    rows.push(toRegisteredDefinition(definition))
  }
  return rows.sort((left, right) => left.label.localeCompare(right.label))
}

export function getPresetFamily(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
  familyId: string,
): PresetFamilyRegistration | undefined {
  return REGISTERED_DEFINITIONS.get(registryKey(namespace, definitionId))?.families.get(familyId)
}

export function getFlatRecognizedPreset(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
  recognizedPresetId: string,
): FlatRecognizedPresetRegistration | undefined {
  return REGISTERED_DEFINITIONS.get(registryKey(namespace, definitionId))?.flatPresets.get(
    recognizedPresetId,
  )
}

export function listPresetFamilies(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
): readonly PresetFamilyRegistration[] {
  const families = REGISTERED_DEFINITIONS.get(registryKey(namespace, definitionId))?.families
  if (!families) return []
  return [...families.values()]
}

export function listRegisteredFamilyPresetIds(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
  familyId: string,
): readonly string[] {
  const family = getPresetFamily(namespace, definitionId, familyId)
  return family?.presets.map((row) => row.id) ?? []
}

export function isRegisteredFamily(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
  familyId: string,
): boolean {
  return (
    REGISTERED_DEFINITIONS.get(registryKey(namespace, definitionId))?.families.has(familyId) ??
    false
  )
}

export function isRegisteredFlatPreset(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
  presetId: string,
): boolean {
  return (
    REGISTERED_DEFINITIONS.get(registryKey(namespace, definitionId))?.flatPresets.has(presetId) ??
    false
  )
}

export type RegisteredDefinitionKey = {
  namespace: MechanicalDefinitionNamespace
  definitionId: string
}

export type StoredMechanicalIdentityFields = {
  familyId?: string
  recognizedPresetId?: string
}
