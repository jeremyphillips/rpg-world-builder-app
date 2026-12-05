import {
  abilityPreviewEligibilityForPolicy,
  buildGroupedSpellcastingAbilityOptions,
  getAbilityLabel,
  resolveAbilityReference,
  SPELLCASTING_ABILITY_GROUP_LABELS,
  spellcastingProfileIndex,
  type Ability,
  type AbilityPreviewPolicyId,
} from '@rpg/contracts'
import type { FieldOption, SelectFieldOptionListItem } from '@rpg/ui/form'

import {
  projectAbilityPreviewTrailing,
  type AbilityPreviewProjectionFacts,
} from '@/lib/forms/project-ability-preview'

import {
  MONSTER_CASTING_SHARE_GROUP_LABEL,
  sharedCastingOptions,
  type FormCastingSections,
} from '../../../../../monsters/lib/casting/spellcasting-sources.lib'
import type { AbilityReferenceFormSlice } from './ability-reference-form-slice'
import { spellCastingSectionsFromFormValues } from './spell-casting-sections-from-form'
import type { AbilityReferencePolicy } from '../compose-envelope-save-authoring-fields'

export type AbilityReferenceSelectGroupLayout = 'save-dc' | 'attack-bonus' | 'spellcasting'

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

function saveDcAbilityGroup(
  policy: AbilityPreviewPolicyId,
  facts: AbilityPreviewProjectionFacts,
): SelectFieldOptionListItem[] {
  const eligibility = abilityPreviewEligibilityForPolicy(policy)
  return [
    {
      kind: 'group',
      label: 'Ability scores',
      options: withTrailingOptions(eligibility, policy, facts),
    },
  ]
}

function explicitAbilityGroups(
  layout: AbilityReferenceSelectGroupLayout,
  policy: AbilityPreviewPolicyId,
  facts: AbilityPreviewProjectionFacts,
): SelectFieldOptionListItem[] {
  if (layout === 'attack-bonus') return attackAbilityGroups(policy, facts)
  if (layout === 'spellcasting') return spellAbilityGroups(policy, facts)
  return saveDcAbilityGroup(policy, facts)
}

function sharedGroupOptions(
  values: Pick<
    AbilityReferenceFormSlice,
    'actions' | 'bonusActions' | 'reactions' | 'legendaryActions'
  >,
  currentActionId: string,
  policy: AbilityPreviewPolicyId,
  facts: AbilityPreviewProjectionFacts,
): SelectFieldOptionListItem | undefined {
  const shared = sharedCastingOptions(values as FormCastingSections, currentActionId)
  if (shared.length === 0) return undefined
  const sections = spellCastingSectionsFromFormValues(values)
  const index = spellcastingProfileIndex(sections)
  const options: FieldOption[] = shared.map((option) => {
    const governing = index.get(option.value)?.ability
    const base: FieldOption = { ...option, value: `shared:${option.value}` }
    if (!governing) return base
    const trailing = projectAbilityPreviewTrailing(policy, facts, governing)
    return trailing ? { ...base, trailing } : base
  })
  return {
    kind: 'group',
    label: MONSTER_CASTING_SHARE_GROUP_LABEL,
    options,
  }
}

/** Builds grouped ability-reference select options with trailing previews. */
export function abilityReferenceSelectOptions(input: {
  layout: AbilityReferenceSelectGroupLayout
  policy: AbilityPreviewPolicyId
  referencePolicy?: AbilityReferencePolicy
  facts: AbilityPreviewProjectionFacts
  formValues: Pick<
    AbilityReferenceFormSlice,
    'actions' | 'bonusActions' | 'reactions' | 'legendaryActions'
  >
  currentActionId: string
}): SelectFieldOptionListItem[] {
  const abilityGroups = explicitAbilityGroups(input.layout, input.policy, input.facts)
  const sharedGroup =
    input.referencePolicy === 'ability-only'
      ? undefined
      : sharedGroupOptions(input.formValues, input.currentActionId, input.policy, input.facts)
  if (input.layout === 'spellcasting') {
    return sharedGroup ? [sharedGroup, ...abilityGroups] : abilityGroups
  }
  return sharedGroup ? [...abilityGroups, sharedGroup] : abilityGroups
}

export function governingAbilityForReference(
  reference: { kind?: string; ability?: Ability; entryId?: string } | undefined,
  formValues: Pick<
    AbilityReferenceFormSlice,
    'actions' | 'bonusActions' | 'reactions' | 'legendaryActions'
  >,
): Ability | undefined {
  if (!reference?.kind) return undefined
  if (reference.kind === 'ability' && reference.ability) return reference.ability
  if (reference.kind === 'shared' && reference.entryId) {
    const index = spellcastingProfileIndex(spellCastingSectionsFromFormValues(formValues))
    return resolveAbilityReference({ kind: 'shared', entryId: reference.entryId }, index)
  }
  return undefined
}
