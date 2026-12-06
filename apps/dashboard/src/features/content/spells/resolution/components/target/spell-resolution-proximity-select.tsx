import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@rpg/ui'
import { useFieldControlProps } from '@rpg/ui/form'
import { useWatch } from 'react-hook-form'

import { useResolutionEditorContext } from '../../hooks/use-resolution-change-confirm'
import { resolutionProximityKindOptions } from '../../lib/form/resolution-form-labels'
import type { ResolutionFormValues } from '../../lib/form/resolution-form-schema'
import { RESOLUTION_FIELD_NAME } from '../../lib/form/resolution-form-values'

/** Proximity select routed through confirm-first change planning (targets mode only). */
export function SpellResolutionProximitySelect() {
  const controlProps = useFieldControlProps()
  const resolution = useWatch({ name: RESOLUTION_FIELD_NAME }) as ResolutionFormValues | undefined
  const { requestResolutionChange } = useResolutionEditorContext()

  if (!resolution || resolution.selectionMode !== 'targets') return null

  const proximityKind = resolution.target?.proximity.kind ?? 'touch'

  return (
    <Select
      value={proximityKind}
      disabled={controlProps.disabled}
      onValueChange={(next) => {
        requestResolutionChange({
          field: 'proximityKind',
          value: next as NonNullable<ResolutionFormValues['target']>['proximity']['kind'],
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
        {resolutionProximityKindOptions.map((option) => (
          <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
