import {
  abilityPreviewEligibilityForPolicy,
  buildGroupedSpellcastingAbilityOptions,
  formatSaveDcDisplay,
  formatSignedModifier,
  getAbilityLabel,
  resolveAbilityPreview,
  SPELLCASTING_ABILITY_GROUP_LABELS,
  type Ability,
  type AbilityPreviewFacts,
  type AbilityPreviewPolicyId,
} from '@rpg/contracts'
import type { FieldOption, SelectFieldOptionListItem, SelectOptionTrailing } from '@rpg/ui/form'

export type AbilitySourcePreviewRole = 'save-dc' | 'attack-bonus'

export type AbilityPreviewProjectionFacts = {
  abilityScores?: Partial<Record<Ability, number>>
  proficiencyBonus?: number
  proficient?: boolean
}

export function abilityPreviewPolicyForBranch(
  role: AbilitySourcePreviewRole,
  branch: 'ability' | 'spell',
): AbilityPreviewPolicyId {
  if (branch === 'spell') {
    return role === 'attack-bonus' ? 'spell-attack' : 'spell-save-dc'
  }
  return role === 'attack-bonus' ? 'ability-attack' : 'ability-save-dc'
}

function scoreForAbility(
  facts: AbilityPreviewProjectionFacts,
  ability: Ability,
): number | undefined {
  const score = facts.abilityScores?.[ability]
  return typeof score === 'number' && Number.isFinite(score) ? score : undefined
}

function previewFactsForAbility(
  facts: AbilityPreviewProjectionFacts,
  ability: Ability,
): AbilityPreviewFacts {
  return {
    abilityScore: scoreForAbility(facts, ability),
    proficiencyBonus: facts.proficiencyBonus,
    proficient: facts.proficient,
  }
}

function policyCalculationKind(policy: AbilityPreviewPolicyId): 'attack' | 'save-dc' {
  return policy === 'ability-attack' || policy === 'spell-attack' ? 'attack' : 'save-dc'
}

function trailingForResolvedPolicy(
  policy: AbilityPreviewPolicyId,
  value: number,
): SelectOptionTrailing {
  if (policyCalculationKind(policy) === 'attack') {
    return { text: `${formatSignedModifier(value)} to hit`, variant: 'strong' }
  }
  return { text: `DC ${value}`, variant: 'strong' }
}

function trailingFromSaveDcDisplay(
  policy: AbilityPreviewPolicyId,
  display: ReturnType<typeof formatSaveDcDisplay>,
): SelectOptionTrailing | undefined {
  if (!display) return undefined
  if (display.kind === 'resolved') {
    return trailingForResolvedPolicy(policy, display.value)
  }
  if (display.kind === 'symbolic') {
    return { text: display.text, variant: 'strong' }
  }
  return undefined
}

export function projectAbilityPreviewTrailing(
  policy: AbilityPreviewPolicyId,
  facts: AbilityPreviewProjectionFacts,
  ability: Ability,
): SelectOptionTrailing | undefined {
  if (policy === 'spell-save-dc') {
    const score = scoreForAbility(facts, ability)
    return trailingFromSaveDcDisplay(
      policy,
      formatSaveDcDisplay(
        { kind: 'caster' },
        { spellcastingAbilityScore: score, proficiencyBonus: facts.proficiencyBonus },
      ),
    )
  }

  if (policy === 'ability-save-dc') {
    const proficient = facts.proficient
    return trailingFromSaveDcDisplay(
      policy,
      formatSaveDcDisplay(
        {
          kind: 'ability',
          reference: { kind: 'ability', ability },
          ...(typeof proficient === 'boolean' ? { proficient } : {}),
        },
        { abilityScores: facts.abilityScores, proficiencyBonus: facts.proficiencyBonus },
      ),
    )
  }

  const result = resolveAbilityPreview(policy, previewFactsForAbility(facts, ability))
  if (result.status !== 'resolved') return undefined
  return trailingForResolvedPolicy(policy, result.value)
}

function withTrailingOptions(
  abilities: readonly Ability[],
  policy: AbilityPreviewPolicyId,
  facts: AbilityPreviewProjectionFacts,
): FieldOption[] {
  return abilities.map((ability) => {
    const option: FieldOption = {
      value: ability,
      label: getAbilityLabel(ability),
    }
    const trailing = projectAbilityPreviewTrailing(policy, facts, ability)
    return trailing ? { ...option, trailing } : option
  })
}

function attackAbilityGroups(
  policy: AbilityPreviewPolicyId,
  facts: AbilityPreviewProjectionFacts,
): SelectFieldOptionListItem[] {
  const eligibility = abilityPreviewEligibilityForPolicy(policy)
  const common = eligibility.filter((id) => id === 'str' || id === 'dex')
  const advanced = eligibility.filter((id) => id !== 'str' && id !== 'dex')
  return [
    {
      kind: 'group',
      label: SPELLCASTING_ABILITY_GROUP_LABELS.common,
      options: withTrailingOptions(common, policy, facts),
    },
    {
      kind: 'group',
      label: SPELLCASTING_ABILITY_GROUP_LABELS.advanced,
      options: withTrailingOptions(advanced, policy, facts),
    },
  ]
}

function spellAbilityGroups(
  policy: AbilityPreviewPolicyId,
  facts: AbilityPreviewProjectionFacts,
): SelectFieldOptionListItem[] {
  return buildGroupedSpellcastingAbilityOptions().map((group) => ({
    kind: 'group' as const,
    label: group.label,
    options: withTrailingOptions(
      group.options.map((option) => option.value as Ability),
      policy,
      facts,
    ),
  }))
}

/** Builds grouped or flat ability select options with resolver-owned trailing metadata. */
export function projectAbilityPreviewOptions(
  policy: AbilityPreviewPolicyId,
  facts: AbilityPreviewProjectionFacts,
): SelectFieldOptionListItem[] {
  if (policy === 'ability-attack') {
    return attackAbilityGroups(policy, facts)
  }
  if (policy === 'spell-attack' || policy === 'spell-save-dc') {
    return spellAbilityGroups(policy, facts)
  }
  const eligibility = abilityPreviewEligibilityForPolicy(policy)
  return withTrailingOptions(eligibility, policy, facts)
}
