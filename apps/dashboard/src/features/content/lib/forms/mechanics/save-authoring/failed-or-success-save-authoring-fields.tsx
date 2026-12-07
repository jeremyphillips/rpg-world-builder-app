import { getResolutionOutcomeResultLabel } from '@rpg/contracts'
import type { FieldVisibility, FormItem } from '@rpg/ui/form'

import { SharedOutcomeAddControl } from './slots/shared-outcome-controls'
import { SharedOutcomeSubsection } from './slots/shared-outcome-subsection.slot'
import {
  readSavingThrowOutcomes,
  savingThrowFailureOrSuccessOutcomeIndex,
} from './saving-throw-outcomes'

export const SHARED_OUTCOME_SECTION_HEADING = getResolutionOutcomeResultLabel(
  'failed-or-successful-save',
)

function sharedOutcomePresentVisibility(outcomesPath: string): FieldVisibility {
  return {
    dependsOn: [outcomesPath],
    visibleWhen: (values) =>
      savingThrowFailureOrSuccessOutcomeIndex(readSavingThrowOutcomes(values[outcomesPath])) !==
      undefined,
  }
}

function sharedOutcomeAbsentVisibility(outcomesPath: string): FieldVisibility {
  return {
    dependsOn: [outcomesPath],
    visibleWhen: (values) =>
      savingThrowFailureOrSuccessOutcomeIndex(readSavingThrowOutcomes(values[outcomesPath])) ===
      undefined,
  }
}

export function failureOrSuccessSaveAuthoringFields(input: {
  outcomesPath: string
  addSlotName: string
  sectionSlotName: string
  controlIdPrefix: string
}): FormItem[] {
  const present = sharedOutcomePresentVisibility(input.outcomesPath)
  const absent = sharedOutcomeAbsentVisibility(input.outcomesPath)

  return [
    {
      kind: 'slot',
      composition: 'content',
      name: input.addSlotName,
      sharedBindingNames: [input.outcomesPath],
      issuePaths: [input.outcomesPath],
      visibility: absent,
      render: ({ namePrefix }) => (
        <SharedOutcomeAddControl
          namePrefix={namePrefix}
          relativeOutcomesPath={input.outcomesPath}
          controlIdPrefix={input.controlIdPrefix}
        />
      ),
    },
    {
      kind: 'slot',
      composition: 'content',
      name: input.sectionSlotName,
      sharedBindingNames: [input.outcomesPath],
      issuePaths: [input.outcomesPath],
      visibility: present,
      render: ({ namePrefix }) => (
        <SharedOutcomeSubsection
          namePrefix={namePrefix}
          relativeOutcomesPath={input.outcomesPath}
          controlIdPrefix={input.controlIdPrefix}
        />
      ),
    },
  ]
}
