import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@rpg/ui'
import { useFieldControlProps } from '@rpg/ui/form'
import { useFormContext, useWatch } from 'react-hook-form'

import { AbilityReferenceSelectControl } from '../../../../../lib/forms/mechanics/save-authoring/ability-reference/ability-reference-select-control'
import { legendarySpellcastingActionOptions } from '../../../../lib/actions/spell/monster-action-casting-summary'
import { MONSTER_LEGENDARY_SPELLCASTING_FIELD_LABEL } from '../../../../lib/actions/spell/monster-spell-form-labels'
import { createMonsterCastingSourceBeforeValueChange } from '../../../../lib/casting/monster-casting-source-change.lib'
import type { MonsterFormValues } from '../../../../lib/form/monster-form-values'

import type { AbilitySourcePreviewRole } from '@/lib/forms/project-ability-preview'

export type MonsterCastingAbilityPreview = AbilitySourcePreviewRole

export function MonsterActionCastingAbilityField({
  name,
  currentActionId = '',
  sourceActionId,
  onBlocked,
  preview,
  beforeValueChange,
}: {
  name: string
  currentActionId?: string
  sourceActionId?: string
  onBlocked?: (message: string) => void
  preview: MonsterCastingAbilityPreview
  beforeValueChange?: (next: string, current: unknown) => boolean
}) {
  const { getValues } = useFormContext<MonsterFormValues>()
  const policyRole = preview === 'attack-bonus' ? 'spell-attack' : 'spell-save-dc'
  const resolvedBeforeValueChange =
    beforeValueChange ??
    createMonsterCastingSourceBeforeValueChange(getValues, sourceActionId, onBlocked)

  return (
    <AbilityReferenceSelectControl
      name={name}
      role={policyRole}
      layout="spellcasting"
      context={{ kind: 'challenge-rating' }}
      currentActionId={currentActionId}
      sourceActionId={sourceActionId}
      onBlocked={onBlocked}
      beforeValueChange={resolvedBeforeValueChange}
    />
  )
}

export function MonsterLegendarySpellcastingActionField({ name }: { name: string }) {
  const controlProps = useFieldControlProps()
  const { setValue } = useFormContext<MonsterFormValues>()
  const values = (useWatch() ?? {}) as MonsterFormValues
  const current = useWatch({ name }) as { kind?: string; entryId?: string } | undefined
  const entryId = current?.kind === 'shared' && current.entryId ? current.entryId : ''
  const options = legendarySpellcastingActionOptions(values)
  return (
    <Select
      value={entryId}
      disabled={controlProps.disabled}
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
    >
      <SelectTrigger
        id={controlProps.id}
        size={controlProps.controlSize}
        aria-describedby={controlProps['aria-describedby']}
        aria-invalid={controlProps['aria-invalid']}
        aria-required={controlProps['aria-required']}
        required={controlProps.required}
        disabled={controlProps.disabled}
      >
        <SelectValue placeholder={MONSTER_LEGENDARY_SPELLCASTING_FIELD_LABEL} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
