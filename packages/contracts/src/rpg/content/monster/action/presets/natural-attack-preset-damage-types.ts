/** Damage types for vocabulary-backed natural attack presets (acquisition + legacy presets). */
export const NATURAL_ATTACK_DAMAGE_TYPE = {
  bite: 'piercing',
  claw: 'slashing',
  slam: 'bludgeoning',
  gore: 'piercing',
  ram: 'bludgeoning',
  sting: 'piercing',
  tail: 'bludgeoning',
  talons: 'slashing',
  tentacle: 'bludgeoning',
  rend: 'slashing',
} as const

export type NaturalAttackVocabularyPresetId = keyof typeof NATURAL_ATTACK_DAMAGE_TYPE

export const NATURAL_ATTACK_PRESET_IDS = Object.keys(NATURAL_ATTACK_DAMAGE_TYPE) as [
  NaturalAttackVocabularyPresetId,
  ...NaturalAttackVocabularyPresetId[],
]
