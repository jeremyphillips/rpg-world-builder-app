import {
  findSpellCastingSource,
  mergeLegendaryActionsBlock,
  proficiencyBonusForChallengeRating,
  type SpellCastingSections,
} from '@rpg/contracts'
import type { FieldOption, SelectFieldOptionListItem } from '@rpg/ui/form'

import {
  abilityPreviewPolicyForBranch,
  projectAbilityPreviewOptions,
  projectAbilityPreviewTrailing,
  type AbilityPreviewProjectionFacts,
  type AbilitySourcePreviewRole,
} from '@/lib/forms/project-ability-preview'

import type { MonsterFormValues } from '../../monster-form-values'
import {
  MONSTER_CASTING_SHARE_GROUP_LABEL,
  sharedCastingOptions,
} from './monster-action-casting-summary'

export type MonsterCastingAbilityPreview = AbilitySourcePreviewRole

function projectionFacts(values: MonsterFormValues): AbilityPreviewProjectionFacts {
  return {
    abilityScores: values.abilityScores,
    proficiencyBonus: proficiencyBonusForChallengeRating(values.challengeRating),
  }
}

function spellCastingSections(values: MonsterFormValues): SpellCastingSections {
  const block = values.legendaryActions
  return {
    actions: values.actions,
    bonusActions: values.bonusActions,
    reactions: values.reactions,
    ...(block ? { legendaryActions: mergeLegendaryActionsBlock(block, block.actions ?? []) } : {}),
  }
}

function withTrailing(
  options: readonly { value: string; label: string }[],
  trailingFor: (value: string) => FieldOption['trailing'],
): FieldOption[] {
  return options.map((option) => {
    const trailing = trailingFor(option.value)
    return trailing ? { ...option, trailing } : option
  })
}

export function monsterCastingAbilitySelectOptions(
  values: MonsterFormValues,
  currentActionId: string,
  preview: MonsterCastingAbilityPreview,
): SelectFieldOptionListItem[] {
  const policy = abilityPreviewPolicyForBranch(preview, 'spell')
  const facts = projectionFacts(values)
  const abilityGroups = projectAbilityPreviewOptions(policy, facts)
  const shared = sharedCastingOptions(values, currentActionId)
  if (shared.length === 0) return abilityGroups

  const sections = spellCastingSections(values)
  const sharedGroup: SelectFieldOptionListItem = {
    kind: 'group',
    label: MONSTER_CASTING_SHARE_GROUP_LABEL,
    options: withTrailing(shared, (entryId) => {
      const source = findSpellCastingSource(sections, entryId)
      return source ? projectAbilityPreviewTrailing(policy, facts, source.ability) : undefined
    }).map((option) => ({ ...option, value: `shared:${option.value}` })),
  }
  return [sharedGroup, ...abilityGroups]
}

/** @deprecated Attack ability rows use AbilitySourcePreviewAbilityField; remove in monster-adopt. */
export function monsterAttackAbilitySelectOptions(
  values: MonsterFormValues,
  proficient: boolean | undefined,
): SelectFieldOptionListItem[] {
  return projectAbilityPreviewOptions('ability-attack', {
    abilityScores: values.abilityScores,
    proficiencyBonus: proficiencyBonusForChallengeRating(values.challengeRating),
    proficient: typeof proficient === 'boolean' ? proficient : undefined,
  })
}

/** @deprecated Use projectAbilityPreviewTrailing; remove in monster-adopt. */
export function spellSaveDcTrailingForAbility(
  values: MonsterFormValues,
  ability: Parameters<typeof projectAbilityPreviewTrailing>[2],
) {
  return projectAbilityPreviewTrailing('spell-save-dc', projectionFacts(values), ability)
}

/** @deprecated Use projectAbilityPreviewTrailing; remove in monster-adopt. */
export function spellAttackTrailingForAbility(
  values: MonsterFormValues,
  ability: Parameters<typeof projectAbilityPreviewTrailing>[2],
) {
  return projectAbilityPreviewTrailing('spell-attack', projectionFacts(values), ability)
}

/** @deprecated Use projectAbilityPreviewTrailing; remove in monster-adopt. */
export function abilityAttackTrailingForAbility(
  values: MonsterFormValues,
  ability: Parameters<typeof projectAbilityPreviewTrailing>[2],
  proficient: boolean | undefined,
) {
  return projectAbilityPreviewTrailing(
    'ability-attack',
    {
      ...projectionFacts(values),
      proficient: typeof proficient === 'boolean' ? proficient : undefined,
    },
    ability,
  )
}
