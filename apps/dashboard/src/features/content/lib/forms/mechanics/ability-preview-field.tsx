import {
  ABILITY_IDS,
  resolveAbilityPreview,
  type Ability,
  type AbilityPreviewContextAdapter,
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
  projectAbilityPreviewOptions,
  type AbilitySourcePreviewRole,
} from '@/lib/forms/project-ability-preview'

import { abilityPreviewIncompleteHint } from './ability-preview-incomplete-hint'
import { useAbilityPreviewContext } from './use-ability-preview-context'

export type AbilitySourcePreviewAbilityFieldProps = {
  name: string
  proficientName: string
  role: AbilitySourcePreviewRole
  context: AbilityPreviewContextAdapter
  label?: string
  placeholder?: string
  required?: boolean
  width?: 'auto' | 'full' | '1/2' | '1/3' | '2/3'
}

function scoreForAbility(
  scores: Partial<Record<Ability, number>> | undefined,
  ability: Ability,
): number | undefined {
  const score = scores?.[ability]
  return typeof score === 'number' && Number.isFinite(score) ? score : undefined
}

export function AbilitySourcePreviewAbilityField({
  name,
  proficientName,
  role,
  context,
  label = 'Ability',
  placeholder = 'Choose',
  required = true,
  width = 'full',
}: AbilitySourcePreviewAbilityFieldProps) {
  const controlSize = useFieldControlSize()
  const { setValue, formState } = useFormContext()
  const contextSnapshot = useAbilityPreviewContext(context)
  const proficient = useWatch({ name: proficientName })
  const current = useWatch({ name })
  const policy = abilityPreviewPolicyForBranch(role, 'ability')

  const projectionFacts = useMemo(
    () => ({
      abilityScores: contextSnapshot.abilityScores,
      proficiencyBonus: contextSnapshot.proficiencyBonus,
      proficient: typeof proficient === 'boolean' ? proficient : undefined,
    }),
    [contextSnapshot.abilityScores, contextSnapshot.proficiencyBonus, proficient],
  )

  const options = useMemo(
    () => projectAbilityPreviewOptions(policy, projectionFacts),
    [policy, projectionFacts],
  )

  const selectedAbility =
    typeof current === 'string' && ABILITY_IDS.some((id) => id === current)
      ? (current as Ability)
      : undefined

  const hint = useMemo(() => {
    if (!selectedAbility) return undefined
    const result = resolveAbilityPreview(policy, {
      abilityScore: scoreForAbility(contextSnapshot.abilityScores, selectedAbility),
      proficiencyBonus: contextSnapshot.proficiencyBonus,
      proficient: typeof proficient === 'boolean' ? proficient : undefined,
    })
    if (result.status === 'incomplete') {
      return abilityPreviewIncompleteHint(result.missing)
    }
    return undefined
  }, [
    contextSnapshot.abilityScores,
    contextSnapshot.proficiencyBonus,
    policy,
    proficient,
    selectedAbility,
  ])

  const value = typeof current === 'string' ? current : ''
  const fieldId = `${name.replaceAll('.', '-')}-ability-preview`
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
        setValue(name as never, (next || undefined) as never, {
          shouldDirty: true,
          shouldValidate: true,
        })
      }}
    />
  )
}
