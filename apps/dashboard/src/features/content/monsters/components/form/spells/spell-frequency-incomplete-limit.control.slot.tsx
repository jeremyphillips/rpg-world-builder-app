import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@rpg/ui'
import { useFieldControlProps } from '@rpg/ui/form'
import { useFormContext, useWatch } from 'react-hook-form'

import {
  limitedUseFromIncompleteSpellLimitKind,
  readIncompleteSpellLimitKind,
  spellFrequencyLimitKindOptions,
} from '../../../lib/actions/spell/monster-spell-frequency'
import { MONSTER_FORM_WRITE_OPTIONS } from '../../../lib/form/monster-form-write-options'

const MONSTER_SPELL_INCOMPLETE_LIMIT_LABEL = 'Limit'

export function MonsterSpellFrequencyIncompleteLimitControlSlot({
  namePrefix,
}: {
  namePrefix?: string
}) {
  const controlProps = useFieldControlProps()
  const { setValue } = useFormContext()
  const spellLimitName = namePrefix ? `${namePrefix}.limitedUse` : 'limitedUse'
  const limitedUse = useWatch({ name: spellLimitName })
  const kind = readIncompleteSpellLimitKind(limitedUse)

  return (
    <Select
      value={kind || undefined}
      disabled={controlProps.disabled}
      onValueChange={(next) => {
        setValue(
          spellLimitName as never,
          limitedUseFromIncompleteSpellLimitKind(next) as never,
          MONSTER_FORM_WRITE_OPTIONS,
        )
      }}
    >
      <SelectTrigger
        id={controlProps.id}
        size={controlProps.controlSize}
        aria-label={MONSTER_SPELL_INCOMPLETE_LIMIT_LABEL}
        aria-describedby={controlProps['aria-describedby']}
        aria-invalid={controlProps['aria-invalid']}
        aria-required={controlProps['aria-required']}
        required={controlProps.required}
        disabled={controlProps.disabled}
      >
        <SelectValue placeholder="Choose" />
      </SelectTrigger>
      <SelectContent>
        {spellFrequencyLimitKindOptions().map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
