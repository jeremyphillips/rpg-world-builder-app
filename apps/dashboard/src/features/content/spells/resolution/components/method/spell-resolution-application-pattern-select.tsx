import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@rpg/ui'
import { useFieldControlProps } from '@rpg/ui/form'
import { useWatch } from 'react-hook-form'

import { useResolutionEditorContext } from '../../hooks/use-resolution-change-confirm'
import type { ResolutionApplicationPatternFormKind } from '../../lib/application-pattern/resolution-application-pattern.lib'
import type { ResolutionFormValues } from '../../lib/form/resolution-form-schema'
import { RESOLUTION_FIELD_NAME } from '../../lib/form/resolution-form-values'
import { resolutionFormToSelectionContext } from '../../lib/selection/resolution-selection-context.lib'
import { buildResolutionApplicationPatternOptions } from '../../lib/selection/resolution-selection-options.lib'

/** Application pattern select routed through confirm-first change planning. */
export function SpellResolutionApplicationPatternSelect() {
  const controlProps = useFieldControlProps()
  const resolution = useWatch({ name: RESOLUTION_FIELD_NAME }) as ResolutionFormValues | undefined
  const { requestResolutionChange } = useResolutionEditorContext()

  if (!resolution) return null

  const context = resolutionFormToSelectionContext(resolution)

  return (
    <Select
      value={resolution.applicationPatternKind ?? 'none'}
      disabled={controlProps.disabled}
      onValueChange={(next) => {
        requestResolutionChange({
          field: 'applicationPatternKind',
          value: next as ResolutionApplicationPatternFormKind,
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
        {buildResolutionApplicationPatternOptions(context).map((option) => (
          <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
