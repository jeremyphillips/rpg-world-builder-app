import {
  ABILITY_IDS,
  ADVANCED_SPELLCASTING_ABILITY_IDS,
  COMMON_SPELLCASTING_ABILITY_IDS,
  type Ability,
} from '../../../vocab/ability'

export const ABILITY_PREVIEW_POLICY_IDS = [
  'ability-attack',
  'ability-save-dc',
  'spell-attack',
  'spell-save-dc',
] as const

export type AbilityPreviewPolicyId = (typeof ABILITY_PREVIEW_POLICY_IDS)[number]

type AbilityPreviewPolicyRow = {
  calculation: 'attack' | 'save-dc'
  proficiency: 'authored' | 'included'
  eligibility: readonly Ability[]
}

const ABILITY_ATTACK_ELIGIBILITY = [
  'str',
  'dex',
  ...ABILITY_IDS.filter((id) => id !== 'str' && id !== 'dex'),
] as const satisfies readonly Ability[]

const SPELLCASTING_ELIGIBILITY = [
  ...COMMON_SPELLCASTING_ABILITY_IDS,
  ...ADVANCED_SPELLCASTING_ABILITY_IDS,
] as const satisfies readonly Ability[]

export const ABILITY_PREVIEW_POLICY_TABLE = {
  'ability-attack': {
    calculation: 'attack',
    proficiency: 'authored',
    eligibility: ABILITY_ATTACK_ELIGIBILITY,
  },
  'ability-save-dc': {
    calculation: 'save-dc',
    proficiency: 'authored',
    eligibility: ABILITY_IDS,
  },
  'spell-attack': {
    calculation: 'attack',
    proficiency: 'included',
    eligibility: SPELLCASTING_ELIGIBILITY,
  },
  'spell-save-dc': {
    calculation: 'save-dc',
    proficiency: 'included',
    eligibility: SPELLCASTING_ELIGIBILITY,
  },
} as const satisfies Record<AbilityPreviewPolicyId, AbilityPreviewPolicyRow>

export function abilityPreviewEligibilityForPolicy(
  policy: AbilityPreviewPolicyId,
): readonly Ability[] {
  return ABILITY_PREVIEW_POLICY_TABLE[policy].eligibility
}
