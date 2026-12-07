import { Checkbox, Field } from '@rpg/ui'
import { useFieldControlProps } from '@rpg/ui/form'
import { useFormContext, useWatch } from 'react-hook-form'

import { MONSTER_FORM_WRITE_OPTIONS } from '../../../../lib/form/monster-form-write-options'

export function MonsterActionTurnLimitControlSlot({
  namePrefix,
  boundName = 'onceUntilNextTurn',
}: {
  namePrefix?: string
  boundName?: string
}) {
  const controlProps = useFieldControlProps()
  const { setValue } = useFormContext()
  const fieldName = namePrefix ? `${namePrefix}.${boundName}` : boundName
  const enabled = useWatch({ name: fieldName })

  return (
    <Field.Control>
      <Checkbox
        id={controlProps.id}
        checked={enabled === true}
        aria-describedby={controlProps['aria-describedby']}
        aria-invalid={controlProps['aria-invalid']}
        disabled={controlProps.disabled}
        onCheckedChange={(checked) => {
          setValue(
            fieldName as never,
            checked === true ? (true as never) : (undefined as never),
            MONSTER_FORM_WRITE_OPTIONS,
          )
        }}
      />
    </Field.Control>
  )
}
