import { CheckboxField, NumberStepper, OptionalFieldDisclosure } from '@rpg/ui'
import {
  optionalDisclosureShellProps,
  resolveOptionalDisclosureActions,
  useFieldControlSize,
  useFieldPresentationSize,
} from '@rpg/ui/form'
import { useFormContext, useWatch } from 'react-hook-form'

import {
  MONSTER_MULTIATTACK_ADD_REPETITION_LABEL,
  MONSTER_MULTIATTACK_OPTIONAL_HINT,
  MONSTER_MULTIATTACK_OPTIONAL_LABEL,
  MONSTER_MULTIATTACK_REMOVE_REPETITION_LABEL,
  MONSTER_MULTIATTACK_TIMES_LABEL,
} from '../../../../lib/actions/multiattack/monster-multiattack-form-labels'
import { MONSTER_FORM_WRITE_OPTIONS } from '../../../../lib/form/monster-form-write-options'
import { multiattackRepetitionDisclosureOpen } from '../../../../lib/actions/multiattack/monster-multiattack-repetition.lib'
import type { MonsterActionDraftRow } from '../../../../lib/actions/draft/monster-action-presets'
import {
  multiattackActionKindById,
  multiattackSectionRowsPathFromStepPrefix,
  multiattackUseStepRepetitionAddVisible,
  multiattackUseStepRepetitionSlotVisible,
} from '../../../../lib/actions/multiattack/monster-multiattack-use-repetition.lib'
import { multiattackTimesStepperBinding } from '../../../../lib/actions/multiattack/monster-multiattack-times-stepper.lib'

export function MonsterMultiattackUseStepRepetitionSlot({
  namePrefix,
  fallbackActionRows,
}: {
  namePrefix?: string
  fallbackActionRows?: readonly MonsterActionDraftRow[]
}) {
  if (!namePrefix) return null
  return (
    <MonsterMultiattackUseStepRepetitionSlotBound
      namePrefix={namePrefix}
      fallbackActionRows={fallbackActionRows}
    />
  )
}

function MonsterMultiattackUseStepRepetitionSlotBound({
  namePrefix,
  fallbackActionRows,
}: {
  namePrefix: string
  fallbackActionRows?: readonly MonsterActionDraftRow[]
}) {
  const presentationSize = useFieldPresentationSize()
  const controlSize = useFieldControlSize()
  const { setValue } = useFormContext()

  const step = (useWatch({ name: namePrefix }) ?? {}) as Record<string, unknown>
  const mode = step.mode
  const isSingle = mode !== 'choice' && !(Array.isArray(step.choices) && step.choices.length > 0)

  const sectionRowsPath = multiattackSectionRowsPathFromStepPrefix(namePrefix)
  const liveActionRows = useWatch({ name: sectionRowsPath }) as MonsterActionDraftRow[] | undefined
  const actionRows =
    liveActionRows && liveActionRows.length > 0 ? liveActionRows : (fallbackActionRows ?? [])
  const actionId = typeof step.actionId === 'string' ? step.actionId : undefined
  const actionKind = multiattackActionKindById(actionId, actionRows)

  if (!isSingle) return null

  const countName = `${namePrefix}.count`
  const count = step.count
  const slotVisible = multiattackUseStepRepetitionSlotVisible({ actionKind, count })
  const addVisible = multiattackUseStepRepetitionAddVisible(actionKind)
  const repetitionOpen = multiattackRepetitionDisclosureOpen(count)
  const repetitionActions = resolveOptionalDisclosureActions({
    intent: 'add',
    subject: 'repetition',
    addLabel: MONSTER_MULTIATTACK_ADD_REPETITION_LABEL,
    removeLabel: MONSTER_MULTIATTACK_REMOVE_REPETITION_LABEL,
  })
  const repetitionFieldId = `${namePrefix.replaceAll('.', '-')}-times`

  return (
    <>
      {slotVisible ? (
        <OptionalFieldDisclosure
          controlId={repetitionFieldId}
          fieldLabel={MONSTER_MULTIATTACK_TIMES_LABEL}
          {...optionalDisclosureShellProps(repetitionActions)}
          open={repetitionOpen}
          onOpenChange={(next) => {
            if (!addVisible) return
            if (next && !repetitionOpen) {
              setValue(countName, 2, MONSTER_FORM_WRITE_OPTIONS)
            }
          }}
          onRemove={() => setValue(countName, undefined, MONSTER_FORM_WRITE_OPTIONS)}
          size={presentationSize}
          controlSize={controlSize}
          addDisabled={repetitionOpen || !addVisible}
        >
          <NumberStepper
            id={repetitionFieldId}
            stepperLabel={MONSTER_MULTIATTACK_TIMES_LABEL}
            aria-label={MONSTER_MULTIATTACK_TIMES_LABEL}
            size={controlSize}
            digits={2}
            min={1}
            step={1}
            emptySeed={2}
            {...multiattackTimesStepperBinding(count)}
            onChange={(next) => setValue(countName, next, MONSTER_FORM_WRITE_OPTIONS)}
          />
        </OptionalFieldDisclosure>
      ) : null}
      <CheckboxField
        id={`${repetitionFieldId}-optional`}
        label={MONSTER_MULTIATTACK_OPTIONAL_LABEL}
        hint={MONSTER_MULTIATTACK_OPTIONAL_HINT}
        size={controlSize}
        checked={step.optional === true}
        onCheckedChange={(checked) =>
          setValue(`${namePrefix}.optional`, checked === true, MONSTER_FORM_WRITE_OPTIONS)
        }
      />
    </>
  )
}
