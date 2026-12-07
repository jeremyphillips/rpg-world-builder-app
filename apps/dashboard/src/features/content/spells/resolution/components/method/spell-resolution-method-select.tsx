import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@rpg/ui'
import { useFieldControlProps } from '@rpg/ui/form'
import { useWatch } from 'react-hook-form'

import type { ResolutionMethodOption } from '@rpg/contracts'

import { useResolutionEditorContext } from '../../hooks/use-resolution-change-confirm'
import type { ResolutionFormValues } from '../../lib/form/resolution-form-schema'
import { RESOLUTION_FIELD_NAME } from '../../lib/form/resolution-form-values'
import { resolutionFormToSelectionContext } from '../../lib/selection/resolution-selection-context.lib'
import { buildResolutionMethodOptions } from '../../lib/selection/resolution-selection-options.lib'

export function resolutionMethodOptionFromForm(
  resolution: ResolutionFormValues | undefined,
): ResolutionMethodOption {
  if (!resolution) return 'ranged-spell'
  if (resolution.methodKind === 'automatic') return 'automatic'
  if (resolution.methodKind === 'saving-throw') return 'saving-throw'
  return resolution.attackType ?? 'ranged-spell'
}

/** Resolution method select routed through confirm-first change planning. */
export function SpellResolutionMethodSelect() {
  const controlProps = useFieldControlProps()
  const resolution = useWatch({ name: RESOLUTION_FIELD_NAME }) as ResolutionFormValues | undefined
  const { requestResolutionChange } = useResolutionEditorContext()

  if (!resolution) return null

  const context = resolutionFormToSelectionContext(resolution)
  const methodValue = resolutionMethodOptionFromForm(resolution)

  return (
    <Select
      value={methodValue}
      disabled={controlProps.disabled}
      onValueChange={(next) => {
        requestResolutionChange({
          field: 'methodOption',
          value: next as ResolutionMethodOption,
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
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {buildResolutionMethodOptions(context).map((option) => (
          <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
