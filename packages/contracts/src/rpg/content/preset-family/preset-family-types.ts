import type { z } from 'zod'

export type ParsedPublishConfig = Record<string, unknown>
export type ParsedDraftConfig = Record<string, unknown>

export type PresetFamilyPreset<TPresetId extends string = string> = {
  id: TPresetId
  label: string
  publishConfig: ParsedPublishConfig
  description?: string
  searchTerms?: readonly string[]
}

export type PresetFamilyGeneric = {
  description: string
  draftConfig: ParsedDraftConfig
  searchTerms?: readonly string[]
}

export type PresetFamilyRegistration<TPresetId extends string = string> = {
  id: string
  label: string
  generic: PresetFamilyGeneric
  presets: readonly PresetFamilyPreset<TPresetId>[]
}

export type FlatRecognizedPresetRegistration = {
  id: string
  label: string
  publishConfig: ParsedPublishConfig
  description?: string
  searchTerms?: readonly string[]
}

export type DefinitionFamilySchemas = {
  publishSchema: z.ZodType
  draftSchema: z.ZodType
}
