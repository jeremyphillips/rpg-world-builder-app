import { formatSignedModifier } from '@rpg/contracts'
import { OptionalFieldDisclosure } from '@rpg/ui'
import { useFieldControlSize, useFieldPresentationSize } from '@rpg/ui/form'
import { useFormContext, useWatch } from 'react-hook-form'

import type { AbilitySourcePreviewRole } from '@/lib/forms/project-ability-preview'

import { useAbilityPreviewContext } from './use-ability-preview-context'
import type { AbilityPreviewContextAdapter } from '@rpg/contracts'

export type AbilityProficiencyDisclosureFieldProps = {
  name: string
  role: AbilitySourcePreviewRole
  context: AbilityPreviewContextAdapter
  governingAbility?: string
}

function contributionPhrase(input: {
  included: boolean
  role: AbilitySourcePreviewRole
  bonusResolved: boolean
  bonus?: number
}): { addLabel: string; addAccessibleName: string; message?: string } {
  if (input.included) {
    if (input.bonusResolved && input.bonus !== undefined) {
      const signed = formatSignedModifier(input.bonus)
      const message =
        input.role === 'attack-bonus' ? `Adds ${signed} to attack rolls.` : `Adds ${signed} to DC.`
      return {
        addLabel: 'Proficiency bonus',
        addAccessibleName: 'Proficiency bonus',
        message,
      }
    }
    return {
      addLabel: 'Proficiency bonus',
      addAccessibleName: 'Proficiency bonus',
      message: 'Adds proficiency bonus once challenge rating is set.',
    }
  }
  if (input.bonusResolved && input.bonus !== undefined) {
    const signed = formatSignedModifier(input.bonus)
    return {
      addLabel: `Include proficiency bonus (${signed})`,
      addAccessibleName: 'Include proficiency bonus',
    }
  }
  return {
    addLabel: 'Include proficiency bonus',
    addAccessibleName: 'Include proficiency bonus',
  }
}

export function AbilityProficiencyDisclosureField({
  name,
  role,
  context,
}: AbilityProficiencyDisclosureFieldProps) {
  const presentationSize = useFieldPresentationSize()
  const controlSize = useFieldControlSize()
  const { setValue } = useFormContext()
  const proficient = useWatch({ name })
  const open = proficient === true
  const snapshot = useAbilityPreviewContext(context)

  const bonusResolved = typeof snapshot.proficiencyBonus === 'number'

  const copy = contributionPhrase({
    included: open,
    role,
    bonusResolved,
    bonus: bonusResolved ? snapshot.proficiencyBonus : undefined,
  })

  const controlId = `${name.replaceAll('.', '-')}-proficiency-disclosure`

  return (
    <OptionalFieldDisclosure
      controlId={controlId}
      fieldLabel={copy.addLabel}
      addLabel={copy.addLabel}
      addAccessibleName={copy.addAccessibleName}
      removeAccessibleName="Remove proficiency bonus"
      removeLabel="Remove proficiency bonus"
      open={open}
      labeled={open}
      hint={open ? copy.message : undefined}
      onOpenChange={(next) =>
        setValue(name, next, { shouldDirty: true, shouldValidate: true, shouldTouch: true })
      }
      onRemove={() =>
        setValue(name, false, { shouldDirty: true, shouldValidate: true, shouldTouch: true })
      }
      size={presentationSize}
      controlSize={controlSize}
    >
      {null}
    </OptionalFieldDisclosure>
  )
}
