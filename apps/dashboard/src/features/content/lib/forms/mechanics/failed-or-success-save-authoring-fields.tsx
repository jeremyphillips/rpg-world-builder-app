import { getResolutionOutcomeResultLabel } from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'
import type { ReactNode } from 'react'

import {
  SHARED_OUTCOME_ADD_LABEL,
  SHARED_OUTCOME_HINT,
} from './failed-or-success-save-authoring-copy'

export const SHARED_OUTCOME_SECTION_HEADING = getResolutionOutcomeResultLabel(
  'failed-or-successful-save',
)

export function failureOrSuccessSaveAuthoringSlotItem(input: {
  slotName: string
  outcomesPath: string
  controlIdPrefix: string
  render: () => ReactNode
}): FormItem {
  return {
    kind: 'slot',
    name: input.slotName,
    sharedBindingNames: [input.outcomesPath],
    issuePaths: [input.outcomesPath],
    render: input.render,
  }
}

export const failureOrSuccessSaveAuthoringHint = {
  text: SHARED_OUTCOME_HINT,
  position: 'below-control' as const,
}

export const failureOrSuccessSaveAuthoringDisclosureSubject = 'shared outcome'

export {
  SHARED_OUTCOME_ADD_LABEL,
  SHARED_OUTCOME_RULES_TEXT_LABEL,
} from './failed-or-success-save-authoring-copy'
