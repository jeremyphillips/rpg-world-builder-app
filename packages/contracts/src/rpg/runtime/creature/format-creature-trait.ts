import {
  type CreatureTraitPresetId,
  getCreatureTraitPresetSentence,
  isConfigurableCreatureTraitPreset,
} from '../../content/creature/trait-presets'
import {
  formatConfigurableCreatureTrait,
  type CreatureTraitFormatRow,
} from './format-configurable-trait'

export type CreatureTraitPresetFormatRow = Omit<CreatureTraitFormatRow, 'preset'> & {
  definitionId: CreatureTraitPresetId
}

export type FormatCreatureTraitInput = {
  /** Phrase from the caller’s subject adapter, such as `the hell hound`. */
  subject: string
  /** Preset row. Configurable fields are read from this object. */
  trait: CreatureTraitPresetFormatRow
}

export type FormattedCreatureTrait = {
  sentence: string
}

/** Stat-block sentence for a creature trait preset. */
export function formatCreatureTrait(
  input: FormatCreatureTraitInput,
): FormattedCreatureTrait | undefined {
  if (isConfigurableCreatureTraitPreset(input.trait.definitionId)) {
    const formatted = formatConfigurableCreatureTrait(input.subject, input.trait)
    return formatted ? { sentence: formatted.sentence } : undefined
  }
  const sentence = getCreatureTraitPresetSentence(input.trait.definitionId, input.subject)
  if (sentence === undefined || sentence === '') return undefined
  return { sentence }
}
