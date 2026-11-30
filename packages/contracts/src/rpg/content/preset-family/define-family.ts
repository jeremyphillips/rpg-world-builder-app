import type { z } from 'zod'

import { AcquisitionSelection } from './acquisition-selection'
import {
  parseDraftConfigForRegistration,
  parsePublishConfigForRegistration,
} from './strict-registration-parse'
import type {
  DefinitionFamilySchemas,
  FlatRecognizedPresetRegistration,
  ParsedDraftConfig,
  ParsedPublishConfig,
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

type PublishInputForSchemas<TSchemas extends DefinitionFamilySchemas | undefined> =
  TSchemas extends DefinitionFamilySchemas ? z.input<TSchemas['publishSchema']> : unknown

type DraftInputForSchemas<TSchemas extends DefinitionFamilySchemas | undefined> =
  TSchemas extends DefinitionFamilySchemas ? z.input<TSchemas['draftSchema']> : unknown

export type DefineFamilyPresetInput<TId extends string, TPublishInput = unknown> = {
  id: TId
  label: string
  initialConfig: TPublishInput
  description?: string
  searchTerms?: readonly string[]
}

export type DefineFamilyInput<
  TPresetId extends string,
  TDraftInput = unknown,
  TPublishInput = unknown,
> = {
  id: string
  label: string
  generic: {
    description: string
    initialConfig: TDraftInput
    searchTerms?: readonly string[]
  }
  presets: readonly [
    DefineFamilyPresetInput<TPresetId, TPublishInput>,
    ...DefineFamilyPresetInput<TPresetId, TPublishInput>[],
  ]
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

export type MechanicalDefinitionWithFamilies<
  TPresetId extends string,
  TSchemas extends DefinitionFamilySchemas | undefined = undefined,
> = {
  readonly id: string
  readonly label: string
  defineFamily(
    input: DefineFamilyInput<
      TPresetId,
      DraftInputForSchemas<TSchemas>,
      PublishInputForSchemas<TSchemas>
    >,
  ): PresetFamilyHandle<TPresetId>
  defineRecognizedPreset(input: {
    id: string
    label: string
    initialConfig: PublishInputForSchemas<TSchemas>
    description?: string
    searchTerms?: readonly string[]
  }): {
    id: string
    label: string
    selection(): AcquisitionSelection
  }
}

type MechanicalDefinitionBaseInput = {
  namespace: MechanicalDefinitionNamespace
  id: string
  label: string
  acquisitionTarget: AcquisitionSelection['payload']['target']
  hosts: readonly CreatureTraitTemplateHost[]
}

const MECHANICAL_SCHEMAS_REQUIRED_MESSAGE =
  'Mechanical definition schemas are required to register preset families or flat presets. Omit schemas only when the definition has no families or flat presets at registration time.'

function optionalRegistrationDescription(value: string | undefined): string | undefined {
  if (value === undefined || value === '') return undefined
  return value
}

function optionalSearchTerms(value: readonly string[] | undefined): readonly string[] | undefined {
  if (value === undefined) return undefined
  return value
}

function requireMechanicalDefinitionSchemas(
  schemas: DefinitionFamilySchemas | undefined,
  definitionId: string,
): DefinitionFamilySchemas {
  if (!schemas) {
    throw new Error(`${MECHANICAL_SCHEMAS_REQUIRED_MESSAGE} (definition "${definitionId}")`)
  }
  return schemas
}

function buildMechanicalDefinitionWithFamilies<TPresetId extends string>(
  definition: MechanicalDefinitionBaseInput & { schemas?: DefinitionFamilySchemas | undefined },
): MechanicalDefinitionWithFamilies<TPresetId, typeof definition.schemas> {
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
        const description = optionalRegistrationDescription(preset.description)
        const searchTerms = optionalSearchTerms(preset.searchTerms)
        return {
          id: preset.id,
          label: preset.label,
          publishConfig: parsePublishConfigForRegistration(
            schemas.publishSchema,
            preset.initialConfig,
            `Preset "${preset.id}" on family "${input.id}"`,
          ) as ParsedPublishConfig,
          ...(description !== undefined ? { description } : {}),
          ...(searchTerms !== undefined ? { searchTerms } : {}),
        }
      })
      const genericSearchTerms = optionalSearchTerms(input.generic.searchTerms)
      const registration: PresetFamilyRegistration<TPresetId> = {
        id: input.id,
        label: input.label,
        generic: {
          description: input.generic.description,
          draftConfig: parseDraftConfigForRegistration(
            schemas.draftSchema,
            input.generic.initialConfig,
            `Generic option on family "${input.id}"`,
          ) as ParsedDraftConfig,
          ...(genericSearchTerms !== undefined ? { searchTerms: genericSearchTerms } : {}),
        },
        presets,
      }
      families.set(input.id, registration)
      registerPresetFamily(definition.namespace, definition.id, registration)
      return buildPresetFamilyHandle(registration, definition.acquisitionTarget)
    },
    defineRecognizedPreset(input) {
      const schemas = requireMechanicalDefinitionSchemas(definition.schemas, definition.id)
      const description = optionalRegistrationDescription(input.description)
      const searchTerms = optionalSearchTerms(input.searchTerms)
      const registration: FlatRecognizedPresetRegistration = {
        id: input.id,
        label: input.label,
        publishConfig: parsePublishConfigForRegistration(
          schemas.publishSchema,
          input.initialConfig,
          `Flat preset "${input.id}" on "${definition.id}"`,
        ) as ParsedPublishConfig,
        ...(description !== undefined ? { description } : {}),
        ...(searchTerms !== undefined ? { searchTerms } : {}),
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

export function createMechanicalDefinition<TPresetId extends string>(
  definition: MechanicalDefinitionBaseInput & { schemas?: undefined },
): MechanicalDefinitionWithFamilies<TPresetId, undefined>

export function createMechanicalDefinition<
  TPresetId extends string,
  TPublishSchema extends z.ZodType,
  TDraftSchema extends z.ZodType,
>(
  definition: MechanicalDefinitionBaseInput & {
    schemas: { publishSchema: TPublishSchema; draftSchema: TDraftSchema }
  },
): MechanicalDefinitionWithFamilies<
  TPresetId,
  { publishSchema: TPublishSchema; draftSchema: TDraftSchema }
>

export function createMechanicalDefinition<TPresetId extends string>(
  definition: MechanicalDefinitionBaseInput & { schemas?: DefinitionFamilySchemas | undefined },
): MechanicalDefinitionWithFamilies<TPresetId, DefinitionFamilySchemas | undefined> {
  return buildMechanicalDefinitionWithFamilies<TPresetId>(definition)
}
