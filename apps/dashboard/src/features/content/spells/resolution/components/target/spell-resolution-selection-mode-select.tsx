import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@rpg/ui'
import { useFieldControlProps } from '@rpg/ui/form'
import { useWatch } from 'react-hook-form'

import type { ResolutionSelectionMode } from '@rpg/contracts'

import { useResolutionEditorContext } from '../../hooks/use-resolution-change-confirm'
import { resolutionSelectionModeOptions } from '../../lib/form/resolution-form-labels'
import type { ResolutionFormValues } from '../../lib/form/resolution-form-schema'
import { RESOLUTION_FIELD_NAME } from '../../lib/form/resolution-form-values'

/** Selection mode select routed through confirm-first change planning. */
export function ResolutionSelectionModeSelect() {
  const controlProps = useFieldControlProps()
  const resolution = useWatch({ name: RESOLUTION_FIELD_NAME }) as ResolutionFormValues | undefined
  const { requestResolutionChange } = useResolutionEditorContext()

  if (!resolution) return null

  return (
    <Select
      value={resolution.selectionMode}
      disabled={controlProps.disabled}
      onValueChange={(next) => {
        requestResolutionChange({
          field: 'selectionMode',
          value: next as ResolutionSelectionMode,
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
        {resolutionSelectionModeOptions.map((option) => (
          <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
