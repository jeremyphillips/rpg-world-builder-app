import { abilityAttackBonus } from './ability-attack-bonus'
import { ABILITY_PREVIEW_POLICY_TABLE, type AbilityPreviewPolicyId } from './ability-preview-policy'
import type { AbilityPreviewProficiency } from './ability-preview-proficiency'
import { abilitySaveDcValue } from './ability-save-dc-value'

export type AbilityPreviewMissing = 'ability-score' | 'proficiency-bonus' | 'proficiency-choice'

export type AbilityPreviewIncomplete = {
  readonly status: 'incomplete'
  readonly missing: AbilityPreviewMissing
}

const ABILITY_PREVIEW_RESOLVED_BRAND: unique symbol = Symbol('AbilityPreviewResolved')

export type AbilityPreviewResolved = {
  readonly status: 'resolved'
  readonly value: number
  readonly [ABILITY_PREVIEW_RESOLVED_BRAND]: true
}

export type AbilityPreviewResult = AbilityPreviewResolved | AbilityPreviewIncomplete

export type AbilityPreviewFacts = {
  /** Selected ability score; must be finite when present. */
  abilityScore?: number
  /** Proficiency bonus from context; required when proficiency applies. */
  proficiencyBonus?: number
  /** Authored proficiency toggle for ability policies only. */
  proficient?: boolean
}

function brandResolved(value: number): AbilityPreviewResolved {
  return {
    status: 'resolved',
    value,
    [ABILITY_PREVIEW_RESOLVED_BRAND]: true,
  }
}

function incomplete(missing: AbilityPreviewMissing): AbilityPreviewIncomplete {
  return { status: 'incomplete', missing }
}

function resolveProficiencyArm(
  policy: AbilityPreviewPolicyId,
  facts: AbilityPreviewFacts,
):
  | { status: 'ready'; proficiency: AbilityPreviewProficiency }
  | { status: 'incomplete'; missing: AbilityPreviewMissing } {
  const row = ABILITY_PREVIEW_POLICY_TABLE[policy]

  if (row.proficiency === 'included') {
    if (facts.proficiencyBonus === undefined) {
      return { status: 'incomplete', missing: 'proficiency-bonus' }
    }
    return {
      status: 'ready',
      proficiency: { applies: true, bonus: facts.proficiencyBonus },
    }
  }

  if (typeof facts.proficient !== 'boolean') {
    return { status: 'incomplete', missing: 'proficiency-choice' }
  }

  if (!facts.proficient) {
    return { status: 'ready', proficiency: { applies: false } }
  }

  if (facts.proficiencyBonus === undefined) {
    return { status: 'incomplete', missing: 'proficiency-bonus' }
  }

  return {
    status: 'ready',
    proficiency: { applies: true, bonus: facts.proficiencyBonus },
  }
}

/** Completeness gate for ability attack and save-DC preview values. */
export function resolveAbilityPreview(
  policy: AbilityPreviewPolicyId,
  facts: AbilityPreviewFacts,
): AbilityPreviewResult {
  const score = facts.abilityScore
  if (score === undefined || !Number.isFinite(score)) {
    return incomplete('ability-score')
  }

  const proficiencyResult = resolveProficiencyArm(policy, facts)
  if (proficiencyResult.status === 'incomplete') {
    return incomplete(proficiencyResult.missing)
  }

  const input = { abilityScore: score, proficiency: proficiencyResult.proficiency }
  const row = ABILITY_PREVIEW_POLICY_TABLE[policy]
  const value = row.calculation === 'attack' ? abilityAttackBonus(input) : abilitySaveDcValue(input)

  return brandResolved(value)
}
