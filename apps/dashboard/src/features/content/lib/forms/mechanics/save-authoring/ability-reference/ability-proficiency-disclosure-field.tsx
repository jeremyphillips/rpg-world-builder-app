import { formatSignedModifier } from '@rpg/contracts'
import { FormField } from '@rpg/ui'
import {
  booleanValueBinding,
  FieldPresenceProvider,
  resolveLeafPresenceFrame,
  useFieldControlSize,
  useFieldPresentationSize,
  useValueCommands,
  type FieldPresenceFrame,
  type OptionalDisclosureConfig,
} from '@rpg/ui/form'
import { useMemo, useCallback } from 'react'
import { useController } from 'react-hook-form'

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
  role,
  context,
}: AbilityProficiencyDisclosureFieldProps) {
  const presentationSize = useFieldPresentationSize()
  const controlSize = useFieldControlSize()
  const { field } = useController({ name })
  const proficient = field.value === true
  const snapshot = useAbilityPreviewContext(context)

  const bonusResolved = typeof snapshot.proficiencyBonus === 'number'

  const copy = contributionPhrase({
    included: proficient,
    role,
    bonusResolved,
    bonus: bonusResolved ? snapshot.proficiencyBonus : undefined,
  })

  const onChange = useCallback(
    (value: unknown) => {
      field.onChange(value)
    },
    [field],
  )

  const disclosure = useMemo((): OptionalDisclosureConfig => {
    return {
      intent: 'add',
      addLabel: copy.addAccessibleName,
      removeLabel: 'Remove proficiency bonus',
      expandWhenPopulated: true,
    }
  }, [copy.addAccessibleName])

  const commands = useValueCommands({ value: field.value, onChange }, booleanValueBinding, {
    disclosure,
    dependencyValues: {},
  })

  const resolvedFrame = resolveLeafPresenceFrame({
    disclosure,
    label: 'Proficiency bonus',
    commands,
    dependencyValues: {},
    gateValues: {},
    binding: booleanValueBinding,
    fullName: name,
  })

  const frame: FieldPresenceFrame | undefined = resolvedFrame
    ? {
        ...resolvedFrame,
        chrome: {
          ...resolvedFrame.chrome,
          addLabel: proficient ? resolvedFrame.chrome.addLabel : copy.addLabel,
          addAccessibleName: copy.addAccessibleName,
        },
      }
    : undefined

  const controlId = `${name.replaceAll('.', '-')}-proficiency-disclosure`

  return (
    <FieldPresenceProvider value={frame}>
      <FormField
        id={controlId}
        label={copy.addLabel}
        hint={proficient ? copy.hint : undefined}
        hintPosition="below-control"
        size={presentationSize}
        controlSize={controlSize}
        wrapControl={false}
      >
        <span className="sr-only" aria-hidden />
      </FormField>
    </FieldPresenceProvider>
  )
}
