import { FieldGroup, Text, TextareaField } from '@rpg/ui'
import { useFieldControlSize, useSlotIssues } from '@rpg/ui/form'
import { useFormContext, useWatch } from 'react-hook-form'

import { CONTENT_FORM_WRITE_OPTIONS } from '../content-form-write-options'
import {
  SHARED_OUTCOME_HINT,
  SHARED_OUTCOME_RULES_TEXT_LABEL,
} from '../mechanics/failed-or-success-save-authoring-copy'
import { SHARED_OUTCOME_SECTION_HEADING } from '../mechanics/failed-or-success-save-authoring-fields'
import {
  readSavingThrowOutcomes,
  saveWatchPath,
  savingThrowFailureOrSuccessNote,
  withSavingThrowFailureOrSuccessOutcome,
} from '../mechanics/saving-throw-outcomes'
import { SharedOutcomeRemoveControl } from './shared-outcome-controls'

export function SharedOutcomeSubsection({
  namePrefix,
  relativeOutcomesPath,
  controlIdPrefix,
}: {
  namePrefix?: string
  relativeOutcomesPath: string
  controlIdPrefix: string
}) {
  const controlSize = useFieldControlSize()
  const { message } = useSlotIssues()
  const { setValue } = useFormContext()
  const outcomesPath = saveWatchPath(namePrefix ?? '', relativeOutcomesPath)
  const outcomes = readSavingThrowOutcomes(useWatch({ name: outcomesPath }))
  const fieldId = `${controlIdPrefix}-shared-outcome-section`

  return (
    <FieldGroup
      id={fieldId}
      legend={SHARED_OUTCOME_SECTION_HEADING}
      headingScale="subsection"
      legendAction={
        <SharedOutcomeRemoveControl outcomesPath={outcomesPath} controlIdPrefix={controlIdPrefix} />
      }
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
    </FieldGroup>
  )
}
