import { formatSignedModifier } from '@rpg/contracts'
import { FieldNode, type BooleanFieldConfig } from '@rpg/ui/form'
import { useMemo } from 'react'
import { useWatch } from 'react-hook-form'

import type { AbilitySourcePreviewRole } from '@/lib/forms/project-ability-preview'

import { useAbilityPreviewContext } from './use-ability-preview-context'
import type { AbilityPreviewContextAdapter } from '@rpg/contracts'

export type AbilityProficiencyDisclosureFieldProps = {
  name: string
  idPrefix: string
  role: AbilitySourcePreviewRole
  context: AbilityPreviewContextAdapter
  governingAbility?: string
}

function contributionPhrase(input: {
  included: boolean
  role: AbilitySourcePreviewRole
  bonusResolved: boolean
  bonus?: number
}): { addLabel: string; addAccessibleName: string; hint?: string } {
  if (input.included) {
    if (input.bonusResolved && input.bonus !== undefined) {
      const signed = formatSignedModifier(input.bonus)
      const hint =
        input.role === 'attack-bonus' ? `Adds ${signed} to attack rolls.` : `Adds ${signed} to DC.`
      return {
        addLabel: 'Proficiency bonus',
        addAccessibleName: 'Proficiency bonus',
        hint,
      }
    }
    return {
      addLabel: 'Proficiency bonus',
      addAccessibleName: 'Proficiency bonus',
      hint: 'Adds proficiency bonus once challenge rating is set.',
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
  idPrefix,
  role,
  context,
}: AbilityProficiencyDisclosureFieldProps) {
  const proficient = useWatch({ name }) === true
  const snapshot = useAbilityPreviewContext(context)

  const bonusResolved = typeof snapshot.proficiencyBonus === 'number'

  const copy = contributionPhrase({
    included: proficient,
    role,
    bonusResolved,
    bonus: bonusResolved ? snapshot.proficiencyBonus : undefined,
  })

  const fieldConfig = useMemo((): BooleanFieldConfig => {
    return {
      type: 'boolean',
      name,
      label: 'Proficiency bonus',
      hint:
        proficient && copy.hint
          ? { text: copy.hint, position: 'below-control' as const }
          : undefined,
      shouldUnregister: false,
      optionalDisclosure: {
        intent: 'add',
        addLabel: copy.addLabel,
        removeLabel: 'Remove proficiency bonus',
        expandWhenPopulated: true,
        openParticipation: 'copyOnly',
      },
    }
  }, [copy.addLabel, copy.hint, name, proficient])

  return <FieldNode config={fieldConfig} idPrefix={idPrefix} />
}
