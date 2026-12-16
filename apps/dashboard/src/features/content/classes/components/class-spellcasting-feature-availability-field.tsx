import { useCallback, useId, useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { ConfirmDialog, SwitchField } from '@rpg/ui'
import { useFieldControlSize } from '@rpg/ui/form'

import {
  CAMPAIGN_ACCESS_AVAILABLE_HINT,
  CAMPAIGN_ACCESS_AVAILABLE_LABEL,
  CAMPAIGN_ACCESS_AVAILABLE_TOOLTIP,
} from '../../lib/campaign-access/campaign-access-labels'

type ClassSpellcastingFeatureAvailabilityFieldProps = {
  namePrefix: string
}

export function ClassSpellcastingFeatureAvailabilityField({
  namePrefix,
}: ClassSpellcastingFeatureAvailabilityFieldProps) {
  const id = useId()
  const controlSize = useFieldControlSize()
  const { control, setValue, getValues } = useFormContext()
  const fieldName = `${namePrefix}.available`
  const available = useWatch({ control, name: fieldName }) !== false
  const [confirmOpen, setConfirmOpen] = useState(false)

  const handleCheckedChange = useCallback(
    (checked: boolean) => {
      const currentlyAvailable = getValues(fieldName) !== false
      if (currentlyAvailable && !checked) {
        setConfirmOpen(true)
        return
      }
      setValue(fieldName, checked, { shouldDirty: true })
    },
    [fieldName, getValues, setValue],
  )

  return (
    <>
      <SwitchField
        id={id}
        label={CAMPAIGN_ACCESS_AVAILABLE_LABEL}
        hint={CAMPAIGN_ACCESS_AVAILABLE_HINT}
        info={CAMPAIGN_ACCESS_AVAILABLE_TOOLTIP}
        labelPosition="settings"
        width="full"
        size={controlSize}
        checked={available}
        onCheckedChange={handleCheckedChange}
      />
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        headline="Make Spellcasting unavailable?"
        description="This class will not gain its Spellcasting feature in this campaign. Its spellcasting configuration will remain on the class and can become available again if the feature is restored."
        confirmLabel="Make unavailable"
        confirmVariant="destructive"
        onConfirm={() => {
          setValue(fieldName, false, { shouldDirty: true })
          setConfirmOpen(false)
        }}
      />
    </>
  )
}
