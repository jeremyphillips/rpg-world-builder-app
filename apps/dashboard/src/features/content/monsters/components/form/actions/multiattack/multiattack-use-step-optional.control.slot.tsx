import { Checkbox, Field } from '@rpg/ui'
import { useFieldControlProps } from '@rpg/ui/form'
import { useFormContext, useWatch } from 'react-hook-form'

import { MONSTER_FORM_WRITE_OPTIONS } from '../../../../lib/form/monster-form-write-options'

export function MonsterMultiattackUseStepOptionalControlSlot({
  namePrefix,
}: {
  namePrefix?: string
}) {
  if (!namePrefix) return null

  const controlProps = useFieldControlProps()
  const { setValue } = useFormContext()
  const optionalName = `${namePrefix}.optional`
  const optional = useWatch({ name: optionalName })

  return (
    <Field.Control>
      <Checkbox
        id={controlProps.id}
        checked={optional === true}
        aria-describedby={controlProps['aria-describedby']}
        aria-invalid={controlProps['aria-invalid']}
        onCheckedChange={(checked) => {
          setValue(optionalName, checked === true ? true : undefined, MONSTER_FORM_WRITE_OPTIONS)
        }}
      />
    </Field.Control>
  )
}
