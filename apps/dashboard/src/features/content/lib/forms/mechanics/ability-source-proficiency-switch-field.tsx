import { SwitchField } from '@rpg/ui'
import { useFormContext, useWatch } from 'react-hook-form'

import type { SwitchFieldConfig } from '@rpg/ui/form'

type AbilitySourceProficiencySwitchFieldProps = Pick<
  SwitchFieldConfig,
  'label' | 'hint' | 'labelPosition' | 'labelVisibility' | 'width'
> & {
  name: string
}

/**
 * Ability-source proficiency presentation. Registration is owned by
 * `AbilitySourceProficiencyPersistField` so this control can hide without dropping the boolean.
 */
export function AbilitySourceProficiencySwitchField({
  name,
  label,
  hint,
  labelPosition,
  labelVisibility,
  width,
}: AbilitySourceProficiencySwitchFieldProps) {
  const { control, setValue } = useFormContext()
  const proficient = useWatch({ control, name })
  const checked = proficient === true
  return (
    <SwitchField
      id={name.replaceAll('.', '-')}
      label={label}
      hint={typeof hint === 'string' ? hint : undefined}
      labelPosition={labelPosition}
      labelVisibility={labelVisibility}
      width={width}
      checked={checked}
      onCheckedChange={(next) =>
        setValue(name, next, { shouldDirty: true, shouldValidate: true, shouldTouch: true })
      }
    />
  )
}
