import { type Ability } from '@rpg/contracts'
import {
  resolveFieldErrorMessage,
  resolveNestedFieldErrorMessage,
  useFieldControlSize,
} from '@rpg/ui/form'
import { useFormContext, useWatch } from 'react-hook-form'

import { AbilityReferenceSelectField } from '../../../../../lib/forms/mechanics/save-authoring/ability-reference/ability-reference-select-field'
import { formatCastingSourceChangeNotice } from '../../../../lib/casting/monster-casting-notices'
import {
  MONSTER_LEGENDARY_SPELLCASTING_FIELD_HINT,
  MONSTER_LEGENDARY_SPELLCASTING_FIELD_LABEL,
} from '../../../../lib/actions/spell/monster-spell-form-labels'
import {
  legendarySpellcastingActionOptions,
  monsterCastingDependentLabels,
} from '../../../../lib/actions/spell/monster-action-casting-summary'
import {
  SPELLCASTING_ABILITY_FIELD_LABEL,
  SPELLCASTING_ABILITY_PRIMARY_HINT,
  SPELLCASTING_ABILITY_SHARED_HINT,
} from '../../../../../lib/forms/mechanics/save-authoring/ability-reference/spellcasting-ability-field-copy'
import type { MonsterFormValues } from '../../../../lib/form/monster-form-values'
import { SelectField } from '@rpg/ui'

import type { AbilitySourcePreviewRole } from '@/lib/forms/project-ability-preview'

export type MonsterCastingAbilityPreview = AbilitySourcePreviewRole

export function MonsterActionCastingAbilityField({
  name,
  currentActionId = '',
  sourceActionId,
  onBlocked,
  required = true,
  profile = 'shared',
  preview,
  hint: hintOverride,
}: {
  name: string
  currentActionId?: string
  sourceActionId?: string
  onBlocked?: (message: string) => void
  required?: boolean
  profile?: 'primary' | 'shared'
  preview: MonsterCastingAbilityPreview
  hint?: string
}) {
  const policyRole = preview === 'attack-bonus' ? 'spell-attack' : 'spell-save-dc'
  const hint =
    hintOverride ??
    (profile === 'primary' ? SPELLCASTING_ABILITY_PRIMARY_HINT : SPELLCASTING_ABILITY_SHARED_HINT)

  const { getValues } = useFormContext<MonsterFormValues>()
  const current = useWatch({ name })

  return (
    <AbilityReferenceSelectField
      name={name}
      role={policyRole}
      layout="spellcasting"
      context={{ kind: 'challenge-rating' }}
      currentActionId={currentActionId}
      label={SPELLCASTING_ABILITY_FIELD_LABEL}
      required={required}
      hint={hint}
      sourceActionId={sourceActionId}
      onBlocked={onBlocked}
      beforeValueChange={(next) => {
        const ability = current as { kind?: string; ability?: Ability } | undefined
        const leavingDirect =
          ability?.kind === 'ability' &&
          typeof ability.ability === 'string' &&
          next !== '' &&
          !next.endsWith(ability.ability)
        if (leavingDirect && sourceActionId) {
          const dependents = monsterCastingDependentLabels(getValues(), sourceActionId)
          if (dependents.length > 0) {
            onBlocked?.(formatCastingSourceChangeNotice(dependents))
            return false
          }
        }
        return true
      }}
    />
  )
}

export function MonsterLegendarySpellcastingActionField({
  name,
  required = true,
}: {
  name: string
  required?: boolean
}) {
  const controlSize = useFieldControlSize()
  const { setValue, formState } = useFormContext<MonsterFormValues>()
  const values = (useWatch() ?? {}) as MonsterFormValues
  const current = useWatch({ name }) as { kind?: string; entryId?: string } | undefined
  const entryId = current?.kind === 'shared' && current.entryId ? current.entryId : ''
  const options = legendarySpellcastingActionOptions(values)
  const fieldId = `${name.replaceAll('.', '-')}-spellcasting-action`
  const error = resolveFieldErrorMessage(resolveNestedFieldErrorMessage(formState.errors, name))

  return (
    <SelectField
      id={fieldId}
      name={name}
      label={MONSTER_LEGENDARY_SPELLCASTING_FIELD_LABEL}
      hint={MONSTER_LEGENDARY_SPELLCASTING_FIELD_HINT}
      required={required}
      placeholder={MONSTER_LEGENDARY_SPELLCASTING_FIELD_LABEL}
      options={options}
      value={entryId}
      size={controlSize}
      width="full"
      error={error}
      invalid={Boolean(error)}
      onValueChange={(next) => {
        if (!next) {
          setValue(name as never, undefined as never, { shouldDirty: true, shouldValidate: true })
          return
        }
        setValue(name as never, { kind: 'shared', entryId: next } as never, {
          shouldDirty: true,
          shouldValidate: true,
        })
      }}
    />
  )
}
