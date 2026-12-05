import type { AbilityPreviewContextAdapter } from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'
import type { ReactNode } from 'react'

import type { AbilitySourcePreviewRole } from '@/lib/forms/project-ability-preview'

import { AbilityProficiencyDisclosureField } from './ability-proficiency-disclosure-field'
import { AbilityReferenceSelectField } from './ability-reference-select-field'
import {
  governingAbilityForReference,
  type AbilityReferenceSelectGroupLayout,
} from './ability-reference-select-options'
import type { AbilityReferencePolicy } from '../compose-envelope-save-authoring-fields'
import type { AbilityReferenceFormSlice } from './ability-reference-form-slice'
import { useFormContext, useWatch } from 'react-hook-form'

export type AbilityCalculationFieldsInput = {
  prefix: string
  role: AbilitySourcePreviewRole
  layout: AbilityReferenceSelectGroupLayout
  context: AbilityPreviewContextAdapter
  currentActionId?: string
  referencePolicy?: AbilityReferencePolicy
  abilityLabel?: string
  abilityRequired?: boolean
  referenceSlotName?: string
  showProficiency?: boolean
  renderReference?: (paths: { referenceName: string; proficientName: string }) => ReactNode
}

export function abilityCalculationFields(input: AbilityCalculationFieldsInput): FormItem[] {
  const referenceName = `${input.prefix}.reference`
  const proficientName = `${input.prefix}.proficient`
  const referenceSlotName = input.referenceSlotName ?? `${input.prefix}.reference`
  const showProficiency = input.showProficiency ?? true

  const referenceSlot: FormItem = {
    kind: 'slot',
    name: referenceSlotName,
    boundNames: [referenceName],
    render: ({ namePrefix }) =>
      input.renderReference ? (
        input.renderReference({
          referenceName: namePrefix ? `${namePrefix}.${referenceName}` : referenceName,
          proficientName: namePrefix ? `${namePrefix}.${proficientName}` : proficientName,
        })
      ) : (
        <AbilityReferenceSelectField
          name={namePrefix ? `${namePrefix}.${referenceName}` : referenceName}
          proficientName={namePrefix ? `${namePrefix}.${proficientName}` : proficientName}
          role={input.role}
          layout={input.layout}
          context={input.context}
          currentActionId={input.currentActionId}
          referencePolicy={input.referencePolicy}
          label={input.abilityLabel}
          required={input.abilityRequired ?? true}
        />
      ),
  }

  if (!showProficiency) return [referenceSlot]

  const proficiencySlot: FormItem = {
    kind: 'slot',
    name: proficientName,
    boundNames: [proficientName],
    render: ({ namePrefix }) => (
      <AbilityCalculationProficiencySlot
        proficientName={namePrefix ? `${namePrefix}.${proficientName}` : proficientName}
        referenceName={namePrefix ? `${namePrefix}.${referenceName}` : referenceName}
        role={input.role}
        context={input.context}
      />
    ),
  }

  return [referenceSlot, proficiencySlot]
}

function AbilityCalculationProficiencySlot({
  proficientName,
  referenceName,
  role,
  context,
}: {
  proficientName: string
  referenceName: string
  role: AbilitySourcePreviewRole
  context: AbilityPreviewContextAdapter
}) {
  const { getValues } = useFormContext<AbilityReferenceFormSlice>()
  const reference = useWatch({ name: referenceName })
  const formSlice = getValues()
  const governingAbility = governingAbilityForReference(reference, formSlice)?.toString()
  return (
    <AbilityProficiencyDisclosureField
      name={proficientName}
      role={role}
      context={context}
      governingAbility={governingAbility}
    />
  )
}
