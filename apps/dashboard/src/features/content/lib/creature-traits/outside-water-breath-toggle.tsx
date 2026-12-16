import type { ReactNode } from 'react'
import { CheckboxOption } from '@rpg/ui'

export const OUTSIDE_WATER_BREATH_TOGGLE_LABEL = 'Hold breath outside water'

export type OutsideWaterBreathToggleProps = {
  enabled: boolean
  onEnable: () => void
  onDisable: () => void
  label?: ReactNode
  id?: string
  describedBy?: string
  disabled?: boolean
  invalid?: boolean
  required?: boolean
}

export function OutsideWaterBreathToggle({
  enabled,
  onEnable,
  onDisable,
  label = OUTSIDE_WATER_BREATH_TOGGLE_LABEL,
  id,
  describedBy,
  disabled,
  invalid,
  required,
}: OutsideWaterBreathToggleProps) {
  return (
    <CheckboxOption
      id={id}
      describedBy={describedBy}
      disabled={disabled}
      invalid={invalid}
      required={required}
      label={label}
      checked={enabled}
      onCheckedChange={(checked) => {
        if (checked) {
          onEnable()
          return
        }
        onDisable()
      }}
    />
  )
}
