import { useFormContext } from 'react-hook-form'
import { Button, Text } from '@rpg/ui'

import { RESOLUTION_SECTION_LABELS } from '../../lib/form/resolution-form-labels'
import { isResolutionFormConfigured } from '../../lib/form/resolution-form-visibility'
import {
  createDefaultResolutionFormValues,
  RESOLUTION_FIELD_NAME,
} from '../../lib/form/resolution-form-values'

/**
 * Empty state with Add resolution action (attack preset defaults).
 * TODO(empty-well): model this setup empty as a shared well component.
 */
export function SpellResolutionEmptyState() {
  const { setValue, getValues } = useFormContext()

  return (
    <div className="space-y-3">
      <Text variant="supporting" role="status">
        {RESOLUTION_SECTION_LABELS.emptyState}
      </Text>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => {
          if (isResolutionFormConfigured(getValues() as Record<string, unknown>)) return

          setValue(RESOLUTION_FIELD_NAME, createDefaultResolutionFormValues(), {
            shouldDirty: true,
            shouldTouch: true,
            shouldValidate: true,
          })
        }}
      >
        {RESOLUTION_SECTION_LABELS.addResolution}
      </Button>
    </div>
  )
}
