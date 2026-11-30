import { AcquisitionSelection } from './acquisition-selection'
import {
  parseDraftConfigForRegistration,
  parsePublishConfigForRegistration,
} from './strict-registration-parse'
import type {
  DefinitionFamilySchemas,
  FlatRecognizedPresetRegistration,
  PresetFamilyPreset,
  PresetFamilyRegistration,
} from './preset-family-types'
import {
  registerFlatPreset,
  registerMechanicalDefinition,
  registerPresetFamily,
  type CreatureTraitTemplateHost,
  type MechanicalDefinitionNamespace,
} from './mechanical-definition-registry'

export const CUSTOM_CONFIGURATION_LABEL = 'Custom configuration'

export type DefineFamilyPresetInput<TId extends string> = {
  id: TId
  label: string
  initialConfig: unknown
}

export type DefineFamilyInput<TPresetId extends string> = {
  id: string
  label: string
  generic: {
    description: string
    initialConfig: unknown
  }
  presets: readonly [DefineFamilyPresetInput<TPresetId>, ...DefineFamilyPresetInput<TPresetId>[]]
}

export type PresetFamilyHandle<TPresetId extends string> = {
  readonly id: string
  readonly label: string
  generic(): AcquisitionSelection
  preset(presetId: TPresetId): AcquisitionSelection
  getPresetLabel(presetId: string): string | undefined
}

export function buildPresetFamilyHandle<TPresetId extends string>(
  registration: PresetFamilyRegistration<TPresetId>,
  target: AcquisitionSelection['payload']['target'],
): PresetFamilyHandle<TPresetId> {
  return {
    id: registration.id,
    label: registration.label,
    generic() {
      return new AcquisitionSelection({
        target,
        familyId: registration.id,
        draftConfig: registration.generic.draftConfig,
      })
    },
    preset(presetId: TPresetId) {
      const preset = registration.presets.find((row) => row.id === presetId)
      if (!preset) throw new Error(`Unknown preset "${presetId}" for family "${registration.id}".`)
      return new AcquisitionSelection({
        target,
        familyId: registration.id,
        recognizedPresetId: preset.id,
        draftConfig: preset.publishConfig,
      })
    },
    getPresetLabel(presetId: string) {
      return registration.presets.find((row) => row.id === presetId)?.label
    },
  }
}

export type MechanicalDefinitionWithFamilies<TPresetId extends string> = {
  readonly id: string
  readonly label: string
  defineFamily(input: DefineFamilyInput<TPresetId>): PresetFamilyHandle<TPresetId>
  defineRecognizedPreset(input: { id: string; label: string; initialConfig: unknown }): {
    id: string
    label: string
    selection(): AcquisitionSelection
  }
}

const MECHANICAL_SCHEMAS_REQUIRED_MESSAGE =
  'Mechanical definition schemas are required to register preset families or flat presets. Omit schemas only when the definition has no families or flat presets at registration time.'

function requireMechanicalDefinitionSchemas(
  schemas: DefinitionFamilySchemas | undefined,
  definitionId: string,
): DefinitionFamilySchemas {
  if (!schemas) {
    throw new Error(`${MECHANICAL_SCHEMAS_REQUIRED_MESSAGE} (definition "${definitionId}")`)
  }
  return schemas
}

export function createMechanicalDefinition<TPresetId extends string>(definition: {
  namespace: MechanicalDefinitionNamespace
  id: string
  label: string
  schemas?: DefinitionFamilySchemas
  acquisitionTarget: AcquisitionSelection['payload']['target']
  hosts: readonly CreatureTraitTemplateHost[]
}): MechanicalDefinitionWithFamilies<TPresetId> {
  registerMechanicalDefinition({
    namespace: definition.namespace,
    definitionId: definition.id,
    label: definition.label,
    schemas: definition.schemas,
    acquisitionTarget: definition.acquisitionTarget,
    hosts: definition.hosts,
  })
  const families = new Map<string, PresetFamilyRegistration<TPresetId>>()

  return {
    id: definition.id,
    label: definition.label,
    defineFamily(input) {
      const schemas = requireMechanicalDefinitionSchemas(definition.schemas, definition.id)
      if (families.has(input.id)) {
        throw new Error(`Family "${input.id}" is already registered on "${definition.id}".`)
      }
      if (input.presets.length === 0) {
        throw new Error(`Family "${input.id}" requires at least one preset.`)
      }
      const presetIds = new Set<string>()
      const presets: PresetFamilyPreset<TPresetId>[] = input.presets.map((preset) => {
        if (presetIds.has(preset.id)) {
          throw new Error(`Duplicate preset id "${preset.id}" on family "${input.id}".`)
        }
        presetIds.add(preset.id)
        return {
          id: preset.id,
          label: preset.label,
          publishConfig: parsePublishConfigForRegistration(
            schemas.publishSchema,
            preset.initialConfig,
            `Preset "${preset.id}" on family "${input.id}"`,
          ) as unknown as PresetFamilyPreset<TPresetId>['publishConfig'],
        }
      })
      const registration: PresetFamilyRegistration<TPresetId> = {
        id: input.id,
        label: input.label,
        generic: {
          description: input.generic.description,
          draftConfig: parseDraftConfigForRegistration(
            schemas.draftSchema,
            input.generic.initialConfig,
            `Generic option on family "${input.id}"`,
          ) as unknown as import('./preset-family-types').ParsedDraftConfig,
        },
        presets,
      }
      families.set(input.id, registration)
      registerPresetFamily(definition.namespace, definition.id, registration)
      return buildPresetFamilyHandle(registration, definition.acquisitionTarget)
    },
    defineRecognizedPreset(input) {
      const schemas = requireMechanicalDefinitionSchemas(definition.schemas, definition.id)
      const registration: FlatRecognizedPresetRegistration = {
        id: input.id,
        label: input.label,
        publishConfig: parsePublishConfigForRegistration(
          schemas.publishSchema,
          input.initialConfig,
          `Flat preset "${input.id}" on "${definition.id}"`,
        ) as unknown as import('./preset-family-types').ParsedPublishConfig,
      }
      registerFlatPreset(definition.namespace, definition.id, registration)
      return {
        id: registration.id,
        label: registration.label,
        selection() {
          return new AcquisitionSelection({
            target: definition.acquisitionTarget,
            recognizedPresetId: registration.id,
            draftConfig: registration.publishConfig,
          })
        },
      }
    },
  }
}
