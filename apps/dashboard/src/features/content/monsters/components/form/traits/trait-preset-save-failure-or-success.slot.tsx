import { OptionalFieldDisclosure, TextareaField } from '@rpg/ui'
import {
  optionalDisclosureShellProps,
  resolveOptionalDisclosureActions,
  useFieldControlSize,
  useSlotIssues,
} from '@rpg/ui/form'
import { useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

import {
  MONSTER_SAVE_FAILURE_OR_SUCCESS_NOTE_LABEL,
  MONSTER_SAVE_OUTCOME_DISCLOSURE_LABEL,
} from '../../../lib/monster-form-labels'
import {
  ensureTraitPresetSaveOutcomeSlots,
  TRAIT_PRESET_SAVE_OUTCOMES_PATH,
  traitPresetSaveFailureOrSuccessNote,
  withTraitPresetSaveFailureOrSuccessOutcome,
  readTraitPresetSaveOutcomes,
} from '@/features/content/lib/creature-traits/trait-preset-save-outcomes'
import { MONSTER_FORM_WRITE_OPTIONS } from '../../../lib/monster-form-write-options'

export function TraitPresetSaveFailureOrSuccessField() {
  const controlSize = useFieldControlSize()
  const { message } = useSlotIssues()
  const { setValue } = useFormContext()
  const path = TRAIT_PRESET_SAVE_OUTCOMES_PATH
  const outcomes = readTraitPresetSaveOutcomes(useWatch({ name: path }))
  const existing = outcomes.find((outcome) => outcome.result === 'failed-or-successful-save')
  const [open, setOpen] = useState(existing != null)
  const expanded = open || existing != null
  const fieldId = 'trait-preset-failure-or-success'
  const actions = resolveOptionalDisclosureActions({
    intent: 'add',
    subject: 'save outcome',
  })

  return (
    <OptionalFieldDisclosure
      controlId={fieldId}
      fieldLabel={MONSTER_SAVE_OUTCOME_DISCLOSURE_LABEL}
      {...optionalDisclosureShellProps(actions)}
      open={expanded}
      labeled={!expanded && Boolean(message)}
      summary={expanded ? undefined : message}
      onOpenChange={(next) => {
        setOpen(next)
        if (next && !existing) {
          const slotted = ensureTraitPresetSaveOutcomeSlots(outcomes)
          setValue(
            path,
            [...slotted, { result: 'failed-or-successful-save', effects: [] }],
            MONSTER_FORM_WRITE_OPTIONS,
          )
        }
      }}
      onRemove={() => {
        setOpen(false)
        setValue(
          path,
          withTraitPresetSaveFailureOrSuccessOutcome(outcomes, ''),
          MONSTER_FORM_WRITE_OPTIONS,
        )
      }}
      size={controlSize}
    >
      <TextareaField
        id={`${fieldId}-note`}
        label={MONSTER_SAVE_FAILURE_OR_SUCCESS_NOTE_LABEL}
        rows={2}
        width="full"
        size={controlSize}
        required
        error={message}
        value={traitPresetSaveFailureOrSuccessNote(outcomes)}
        onChange={(event) => {
          setValue(
            path,
            withTraitPresetSaveFailureOrSuccessOutcome(outcomes, event.target.value),
            MONSTER_FORM_WRITE_OPTIONS,
          )
        }}
      />
    </OptionalFieldDisclosure>
  )
}
