import { creatureTraitTemplateDefinitions } from '../creature/traits/template-definitions'
import { flatMonsterTraitDefinitions } from '../monster/traits/presets/flat-preset-definitions'
import { monsterTraitFamilyDefinitions } from '../monster/traits/presets/preset-family-definitions'
import { saveTraitMechanicalDefinition } from '../creature/traits/assignment/save-definition'
import {
  multiattackMechanicalDefinition,
  spellMechanicalDefinition,
} from '../monster/action/presets/action-mechanical-definition-registrations'
import {
  naturalWeaponMechanicalDefinition,
  saveMechanicalDefinition,
} from '../monster/action/presets/action-preset-family-registrations'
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

const registryKey = (namespace: MechanicalDefinitionNamespace, definitionId: string): string =>
  JSON.stringify([namespace, definitionId])

export function indexMechanicalDefinitions(
  definitions: readonly RegisteredMechanicalDefinition[],
): ReadonlyMap<string, RegisteredMechanicalDefinition> {
  const index = new Map<string, RegisteredMechanicalDefinition>()
  for (const definition of definitions) {
    const key = registryKey(definition.namespace, definition.definitionId)
    if (index.has(key)) {
      throw new Error(
        `Duplicate mechanical definition "${definition.definitionId}" in namespace "${definition.namespace}".`,
      )
    }
    index.set(key, definition)
  }
  return index
}

function toRegisteredDefinition(
  definition: RegisteredMechanicalDefinition,
): RegisteredMechanicalDefinition {
  return Object.freeze({
    ...definition,
    families: new Map(definition.families),
    flatPresets: new Map(definition.flatPresets),
  })
}

const REGISTERED_DEFINITIONS = indexMechanicalDefinitions([
  ...creatureTraitTemplateDefinitions,
  ...flatMonsterTraitDefinitions,
  ...monsterTraitFamilyDefinitions,
  saveTraitMechanicalDefinition.snapshot(),
  multiattackMechanicalDefinition.snapshot(),
  spellMechanicalDefinition.snapshot(),
  naturalWeaponMechanicalDefinition.snapshot(),
  saveMechanicalDefinition.snapshot(),
])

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
  return Object.freeze(rows.sort((left, right) => left.label.localeCompare(right.label)))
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
  return Object.freeze(families ? [...families.values()] : [])
}

export function listRegisteredFamilyPresetIds(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
  familyId: string,
): readonly string[] {
  const family = getPresetFamily(namespace, definitionId, familyId)
  return Object.freeze(family?.presets.map((row) => row.id) ?? [])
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
