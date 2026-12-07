import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@rpg/ui'
import { useFieldControlProps } from '@rpg/ui/form'
import { useFormContext, useWatch } from 'react-hook-form'

import { MONSTER_SPELL_FREQUENCY_LABEL } from '../../../lib/actions/spell/monster-spell-form-labels'
import {
  limitedUseFromSpellFrequency,
  monsterSpellFrequencyActionPathFromRowPrefix,
  readSpellFrequency,
  SPELL_ENTRY_FREQUENCY_AT_WILL,
  SPELL_ENTRY_FREQUENCY_SHARED,
  spellEntryFrequencyLabel,
  spellFrequencyControlIsShared,
  spellFrequencyOptions,
} from '../../../lib/actions/spell/monster-spell-frequency'
import { MONSTER_FORM_WRITE_OPTIONS } from '../../../lib/form/monster-form-write-options'

export function MonsterSpellFrequencySelectControlSlot({ namePrefix }: { namePrefix?: string }) {
  const controlProps = useFieldControlProps()
  const { setValue } = useFormContext()
  const spellLimitName = namePrefix ? `${namePrefix}.limitedUse` : 'limitedUse'
  const actionPath = monsterSpellFrequencyActionPathFromRowPrefix(namePrefix)
  const actionLimitName = actionPath ? `${actionPath}.limitedUse` : 'limitedUse'
  const spellLimitedUse = useWatch({ name: spellLimitName })
  const actionLimitedUse = useWatch({ name: actionLimitName })
  const reading = readSpellFrequency(spellLimitedUse)

  const shared = spellFrequencyControlIsShared(spellLimitedUse, actionLimitedUse)
  const options = shared
    ? [
        {
          value: SPELL_ENTRY_FREQUENCY_SHARED,
          label: spellEntryFrequencyLabel(spellLimitedUse, actionLimitedUse) ?? '',
        },
      ]
    : spellFrequencyOptions(reading)
  const value = shared
    ? SPELL_ENTRY_FREQUENCY_SHARED
    : reading.status === 'daily'
      ? String(reading.count)
      : reading.status === 'unsupported'
        ? 'custom'
        : SPELL_ENTRY_FREQUENCY_AT_WILL

  return (
    <Select
      value={value}
      disabled={controlProps.disabled || shared}
      onValueChange={(next) => {
        const limitedUse = limitedUseFromSpellFrequency(next)
        if (limitedUse === 'unchanged') return
        setValue(spellLimitName as never, limitedUse as never, MONSTER_FORM_WRITE_OPTIONS)
      }}
    >
      <SelectTrigger
        id={controlProps.id}
        size={controlProps.controlSize}
        aria-label={MONSTER_SPELL_FREQUENCY_LABEL}
        aria-describedby={controlProps['aria-describedby']}
        aria-invalid={controlProps['aria-invalid']}
        aria-required={controlProps['aria-required']}
        required={controlProps.required}
        disabled={controlProps.disabled || shared}
      >
        <SelectValue />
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
