import type { AbilityPreviewContextAdapter } from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'
import type { ReactNode } from 'react'

import type { AbilitySourcePreviewRole } from '@/lib/forms/project-ability-preview'

import { AbilityCalculationProficiencySlot } from './ability-calculation-proficiency-slot'
import { AbilityReferenceSelectControl } from './ability-reference-select-control'
import type { AbilityReferenceSelectGroupLayout } from './ability-reference-select-options'
import type { AbilityReferencePolicy } from '../compose-envelope-save-authoring-fields'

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
    composition: 'control',
    name: referenceSlotName,
    boundNames: [referenceName],
    heading: { label: input.abilityLabel ?? 'Ability' },
    required: input.abilityRequired ?? true,
    width: 'full',
    render: ({ namePrefix }) =>
      input.renderReference ? (
        input.renderReference({
          referenceName: namePrefix ? `${namePrefix}.${referenceName}` : referenceName,
          proficientName: namePrefix ? `${namePrefix}.${proficientName}` : proficientName,
        })
      ) : (
        <AbilityReferenceSelectControl
          name={namePrefix ? `${namePrefix}.${referenceName}` : referenceName}
          proficientName={namePrefix ? `${namePrefix}.${proficientName}` : proficientName}
          role={input.role}
          layout={input.layout}
          context={input.context}
          currentActionId={input.currentActionId}
          referencePolicy={input.referencePolicy}
        />
      ),
  }

  if (!showProficiency) return [referenceSlot]

  const proficiencySlot: FormItem = {
    kind: 'slot',
    composition: 'content',
    name: proficientName,
    boundNames: [proficientName],
    width: 'full',
    render: ({ namePrefix, idPrefix }) => (
      <AbilityCalculationProficiencySlot
        proficientName={namePrefix ? `${namePrefix}.${proficientName}` : proficientName}
        referenceName={namePrefix ? `${namePrefix}.${referenceName}` : referenceName}
        role={input.role}
        context={input.context}
        idPrefix={idPrefix}
      />
    ),
  }

  return [referenceSlot, proficiencySlot]
}
