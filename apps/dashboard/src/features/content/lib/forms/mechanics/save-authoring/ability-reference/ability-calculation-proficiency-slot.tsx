import type { AbilityPreviewContextAdapter } from '@rpg/contracts'
import { useFormContext, useWatch } from 'react-hook-form'

import type { AbilitySourcePreviewRole } from '@/lib/forms/project-ability-preview'

import { AbilityProficiencyDisclosureField } from './ability-proficiency-disclosure-field'
import { governingAbilityForReference } from './ability-reference-select-options'
import type { AbilityReferenceFormSlice } from './ability-reference-form-slice'

export function AbilityCalculationProficiencySlot({
  proficientName,
  referenceName,
  role,
  context,
  idPrefix,
}: {
  proficientName: string
  referenceName: string
  role: AbilitySourcePreviewRole
  context: AbilityPreviewContextAdapter
  idPrefix: string
}) {
  const { getValues } = useFormContext<AbilityReferenceFormSlice>()
  const reference = useWatch({ name: referenceName })
  const formSlice = getValues()
  const governingAbility = governingAbilityForReference(reference, formSlice)?.toString()
  return (
    <AbilityProficiencyDisclosureField
      name={proficientName}
      idPrefix={idPrefix}
      role={role}
      context={context}
      governingAbility={governingAbility}
    />
  )
}
