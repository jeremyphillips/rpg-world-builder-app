import {
  ABILITY_IDS,
  resolveAbilityPreview,
  type Ability,
  type AbilityPreviewContextAdapter,
  type AbilityReference,
} from '@rpg/contracts'
import { SelectField } from '@rpg/ui'
import {
  resolveFieldErrorMessage,
  resolveNestedFieldErrorMessage,
  useFieldControlSize,
} from '@rpg/ui/form'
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

export type AbilityReferenceSelectFieldProps = {
  name: string
  proficientName?: string
  role: AbilitySourcePreviewRole | 'spell-save-dc' | 'spell-attack'
  layout: AbilityReferenceSelectGroupLayout
  context: AbilityPreviewContextAdapter
  currentActionId?: string
  referencePolicy?: AbilityReferencePolicy
  label?: string
  placeholder?: string
  required?: boolean
  width?: 'auto' | 'full' | '1/2' | '1/3' | '2/3'
  hint?: string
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

export function AbilityReferenceSelectField({
  name,
  proficientName,
  role,
  layout,
  context,
  currentActionId = '',
  referencePolicy = 'ability-and-shared-casting',
  label = 'Ability',
  placeholder = 'Choose',
  required = true,
  width = 'full',
  hint: hintOverride,
  onBlocked,
  sourceActionId,
  beforeValueChange,
}: AbilityReferenceSelectFieldProps) {
  const controlSize = useFieldControlSize()
  const { getValues, setValue, formState } = useFormContext<AbilityReferenceFormSlice>()
  const contextSnapshot = useAbilityPreviewContext(context)
  const proficient = useWatch({ name: proficientName ?? '__absent' })
  const current = useWatch({ name })
  const watched = useWatch({ name: [...WATCHED_SECTION_FIELDS] })

  const policy = useMemo(() => {
    if (role === 'spell-save-dc' || role === 'spell-attack') return role
    return abilityPreviewPolicyForBranch(role, 'ability')
  }, [role])

  const projectionFacts = useMemo(
    () => ({
      abilityScores: contextSnapshot.abilityScores,
      proficiencyBonus: contextSnapshot.proficiencyBonus,
      proficient: proficientName && typeof proficient === 'boolean' ? proficient : undefined,
    }),
    [contextSnapshot.abilityScores, contextSnapshot.proficiencyBonus, proficient, proficientName],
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
        layout,
        policy,
        referencePolicy,
        facts: projectionFacts,
        formValues: formSlice,
        currentActionId,
      }),
    [layout, policy, referencePolicy, projectionFacts, formSlice, currentActionId],
  )

  const governingAbility = useMemo(
    () => governingAbilityForReference(current as AbilityReference | undefined, formSlice),
    [current, formSlice],
  )

  const hint = useMemo(() => {
    if (hintOverride) return hintOverride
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
    hintOverride,
    policy,
    projectionFacts.proficient,
  ])

  const value = encodeReferenceValue(current)
  const fieldId = `${name.replaceAll('.', '-')}-ability-reference`
  const error = resolveFieldErrorMessage(resolveNestedFieldErrorMessage(formState.errors, name))

  return (
    <SelectField
      id={fieldId}
      name={name}
      label={label}
      required={required}
      placeholder={placeholder}
      hint={hint}
      options={options}
      value={value}
      size={controlSize}
      width={width}
      error={error}
      invalid={Boolean(error)}
      onValueChange={(next) => {
        if (beforeValueChange && !beforeValueChange(next, current)) {
          onBlocked?.('')
          return
        }
        const leavingDirect =
          isDirectAbilityReference(current) && !ABILITY_IDS.some((id) => id === next)
        if (leavingDirect && sourceActionId && onBlocked) {
          onBlocked('')
          return
        }
        const decoded = decodeReferenceValue(next)
        setValue(name as never, decoded as never, {
          shouldDirty: true,
          shouldValidate: true,
        })
      }}
    />
  )
}
