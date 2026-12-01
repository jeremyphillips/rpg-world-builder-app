const TRAIT_PRESET_SAVE_TARGETING_DEFINITIONS = new Set<string>()

/** Records a trait definition whose save body uses the trait preset save targeting binding. */
export function registerTraitPresetSaveTargetingDefinition(definitionId: string): void {
  if (!definitionId.trim()) {
    throw new Error('Trait preset save targeting definition id is required.')
  }
  TRAIT_PRESET_SAVE_TARGETING_DEFINITIONS.add(definitionId)
}

export function isTraitPresetSaveTargetingDefinition(definitionId: string | undefined): boolean {
  if (!definitionId) return false
  return TRAIT_PRESET_SAVE_TARGETING_DEFINITIONS.has(definitionId)
}
