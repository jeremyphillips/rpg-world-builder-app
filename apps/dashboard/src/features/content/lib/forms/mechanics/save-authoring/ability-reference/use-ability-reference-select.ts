import {
  ABILITY_IDS,
  resolveAbilityPreview,
  type Ability,
  type AbilityPreviewContextAdapter,
  type AbilityReference,
} from '@rpg/contracts'
import { useMemo } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

import {
  abilityPreviewPolicyForBranch,
  type AbilitySourcePreviewRole,
} from '@/lib/forms/project-ability-preview'

import {
  abilityReferenceSelectOptions,
  governingAbilityForReference,
  type AbilityReferenceSelectGroupLayout,
} from './ability-reference-select-options'
import { abilityPreviewIncompleteHint } from './ability-preview-incomplete-hint'
import { useAbilityPreviewContext } from './use-ability-preview-context'
import type { AbilityReferenceFormSlice } from './ability-reference-form-slice'
import type { AbilityReferencePolicy } from '../compose-envelope-save-authoring-fields'

const WATCHED_SECTION_FIELDS = [
  'abilityScores',
  'challengeRating',
  'actions',
  'bonusActions',
  'reactions',
] as const

export type UseAbilityReferenceSelectInput = {
  name: string
  proficientName?: string
  role: AbilitySourcePreviewRole | 'spell-save-dc' | 'spell-attack'
  layout: AbilityReferenceSelectGroupLayout
  context: AbilityPreviewContextAdapter
  currentActionId?: string
  referencePolicy?: AbilityReferencePolicy
  hintOverride?: string
  onBlocked?: (message: string) => void
  sourceActionId?: string
  beforeValueChange?: (next: string, current: unknown) => boolean
}

function encodeReferenceValue(reference: unknown): string {
  if (!reference || typeof reference !== 'object') return ''
  const value = reference as { kind?: string; ability?: string; entryId?: string }
  if (value.kind === 'ability' && value.ability) return value.ability
  if (value.kind === 'shared' && value.entryId) return `shared:${value.entryId}`
  return ''
}

function decodeReferenceValue(next: string): AbilityReference | undefined {
  if (!next) return undefined
  if (next.startsWith('shared:')) {
    return { kind: 'shared', entryId: next.slice('shared:'.length) }
  }
  if (ABILITY_IDS.some((id) => id === next)) {
    return { kind: 'ability', ability: next as Ability }
  }
  return undefined
}

function isDirectAbilityReference(value: unknown): value is { kind: 'ability'; ability: Ability } {
  if (!value || typeof value !== 'object') return false
  const reference = value as { kind?: string; ability?: string }
  return (
    reference.kind === 'ability' &&
    typeof reference.ability === 'string' &&
    ABILITY_IDS.some((id) => id === reference.ability)
  )
}

export function useAbilityReferenceSelect(input: UseAbilityReferenceSelectInput) {
  const { getValues, setValue } = useFormContext<AbilityReferenceFormSlice>()
  const contextSnapshot = useAbilityPreviewContext(input.context)
  const proficient = useWatch({ name: input.proficientName ?? '__absent' })
  const current = useWatch({ name: input.name })
  const watched = useWatch({ name: [...WATCHED_SECTION_FIELDS] })

  const policy = useMemo(() => {
    if (input.role === 'spell-save-dc' || input.role === 'spell-attack') return input.role
    return abilityPreviewPolicyForBranch(input.role, 'ability')
  }, [input.role])

  const projectionFacts = useMemo(
    () => ({
      abilityScores: contextSnapshot.abilityScores,
      proficiencyBonus: contextSnapshot.proficiencyBonus,
      proficient: input.proficientName && typeof proficient === 'boolean' ? proficient : undefined,
    }),
    [
      contextSnapshot.abilityScores,
      contextSnapshot.proficiencyBonus,
      proficient,
      input.proficientName,
    ],
  )

  const formSlice = useMemo(() => {
    const [abilityScores, challengeRating, actions, bonusActions, reactions] = watched ?? []
    return {
      abilityScores,
      challengeRating,
      actions,
      bonusActions,
      reactions,
      legendaryActions: getValues('legendaryActions'),
    } as Pick<
      AbilityReferenceFormSlice,
      'actions' | 'bonusActions' | 'reactions' | 'legendaryActions'
    >
  }, [getValues, watched])

  const options = useMemo(
    () =>
      abilityReferenceSelectOptions({
        layout: input.layout,
        policy,
        referencePolicy: input.referencePolicy ?? 'ability-and-shared-casting',
        facts: projectionFacts,
        formValues: formSlice,
        currentActionId: input.currentActionId ?? '',
      }),
    [
      input.layout,
      policy,
      input.referencePolicy,
      projectionFacts,
      formSlice,
      input.currentActionId,
    ],
  )

  const governingAbility = useMemo(
    () => governingAbilityForReference(current as AbilityReference | undefined, formSlice),
    [current, formSlice],
  )

  const hint = useMemo(() => {
    if (input.hintOverride) return input.hintOverride
    if (!governingAbility) return undefined
    const score = contextSnapshot.abilityScores?.[governingAbility]
    const result = resolveAbilityPreview(policy, {
      abilityScore: typeof score === 'number' && Number.isFinite(score) ? score : undefined,
      proficiencyBonus: contextSnapshot.proficiencyBonus,
      proficient: projectionFacts.proficient,
    })
    if (result.status === 'incomplete') {
      return abilityPreviewIncompleteHint(result.missing)
    }
    return undefined
  }, [
    contextSnapshot.abilityScores,
    contextSnapshot.proficiencyBonus,
    governingAbility,
    input.hintOverride,
    policy,
    projectionFacts.proficient,
  ])

  const value = encodeReferenceValue(current)

  const onValueChange = (next: string) => {
    if (input.beforeValueChange && !input.beforeValueChange(next, current)) {
      input.onBlocked?.('')
      return
    }
    const leavingDirect =
      isDirectAbilityReference(current) && !ABILITY_IDS.some((id) => id === next)
    if (leavingDirect && input.sourceActionId && input.onBlocked) {
      input.onBlocked?.('')
      return
    }
    const decoded = decodeReferenceValue(next)
    setValue(input.name as never, decoded as never, {
      shouldDirty: true,
      shouldValidate: true,
    })
  }

  return { value, options, hint, onValueChange }
}
