import { OptionalFieldDisclosure, Text, TextareaField } from '@rpg/ui'
import {
  optionalDisclosureShellProps,
  resolveOptionalDisclosureActions,
  useFieldControlSize,
  useSlotIssues,
} from '@rpg/ui/form'
import { useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

import {
  SHARED_OUTCOME_ADD_LABEL,
  SHARED_OUTCOME_HINT,
  SHARED_OUTCOME_RULES_TEXT_LABEL,
} from '../mechanics/failed-or-success-save-authoring-copy'
import {
  failureOrSuccessSaveAuthoringDisclosureSubject,
  SHARED_OUTCOME_SECTION_HEADING,
} from '../mechanics/failed-or-success-save-authoring-fields'
import { CONTENT_FORM_WRITE_OPTIONS } from '../content-form-write-options'
import {
  ensureSavingThrowOutcomeSlots,
  readSavingThrowOutcomes,
  saveOutcomesPath,
  savingThrowFailureOrSuccessNote,
  withSavingThrowFailureOrSuccessOutcome,
  type SavingThrowOutcome,
} from '../mechanics/saving-throw-outcomes'

export type FailureOrSuccessFieldProps = {
  outcomesPath: string
  controlIdPrefix: string
}

export function FailureOrSuccessField({
  outcomesPath,
  controlIdPrefix,
}: FailureOrSuccessFieldProps) {
  const controlSize = useFieldControlSize()
  const { message } = useSlotIssues()
  const { getValues, setValue } = useFormContext()
  const outcomes = readSavingThrowOutcomes(useWatch({ name: outcomesPath }))
  const existing = outcomes.find((outcome) => outcome.result === 'failed-or-successful-save')
  const [open, setOpen] = useState(existing != null)
  const expanded = open || existing != null
  const fieldId = `${controlIdPrefix}-failure-or-success`
  const actions = resolveOptionalDisclosureActions({
    intent: 'add',
    subject: failureOrSuccessSaveAuthoringDisclosureSubject,
  })

  return (
    <OptionalFieldDisclosure
      controlId={fieldId}
      fieldLabel={expanded ? SHARED_OUTCOME_SECTION_HEADING : SHARED_OUTCOME_ADD_LABEL}
      addLabel={actions.addLabel ?? SHARED_OUTCOME_ADD_LABEL}
      {...optionalDisclosureShellProps(actions)}
      open={expanded}
      labeled={!expanded && Boolean(message)}
      summary={expanded ? undefined : message}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) {
          const current = readSavingThrowOutcomes(getValues(outcomesPath))
          const hasShared = current.some(
            (outcome) => outcome.result === 'failed-or-successful-save',
          )
          if (!hasShared) {
            const slotted = ensureSavingThrowOutcomeSlots(current)
            setValue(
              outcomesPath,
              [
                ...slotted,
                { result: 'failed-or-successful-save', effects: [] },
              ] as SavingThrowOutcome[],
              CONTENT_FORM_WRITE_OPTIONS,
            )
          }
        }
      }}
      onRemove={() => {
        setOpen(false)
        setValue(
          outcomesPath,
          withSavingThrowFailureOrSuccessOutcome(outcomes, ''),
          CONTENT_FORM_WRITE_OPTIONS,
        )
      }}
      size={controlSize}
    >
      <Text as="p" variant="caption">
        {SHARED_OUTCOME_HINT}
      </Text>
      <TextareaField
        id={`${fieldId}-note`}
        label={SHARED_OUTCOME_RULES_TEXT_LABEL}
        rows={2}
        width="full"
        size={controlSize}
        required
        error={message}
        value={savingThrowFailureOrSuccessNote(outcomes)}
        onChange={(event) => {
          setValue(
            outcomesPath,
            withSavingThrowFailureOrSuccessOutcome(outcomes, event.target.value),
            CONTENT_FORM_WRITE_OPTIONS,
          )
        }}
      />
    </OptionalFieldDisclosure>
  )
}

export function SavingThrowFailureOrSuccessField({ namePrefix }: { namePrefix: string }) {
  const outcomesPath = saveOutcomesPath(namePrefix)
  return (
    <FailureOrSuccessField
      outcomesPath={outcomesPath}
      controlIdPrefix={namePrefix.replaceAll('.', '-')}
    />
  )
}
