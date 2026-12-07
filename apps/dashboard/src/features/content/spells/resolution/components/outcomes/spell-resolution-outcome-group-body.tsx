import { createElement } from 'react'
import { getResolutionOutcomeAuthoringLabel } from '@rpg/contracts'
import { FormItems, type FormItem } from '@rpg/ui/form'

import { spellOutcomeEffectsArray } from '../../lib/form/spell-outcome-effects-array'
import { RESOLUTION_FIELD_NAME } from '../../lib/form/resolution-form-values'
import { SpellOutcomeApplicationStatus } from './spell-outcome-application-status'

function outcomeBranchBodyFormItems(
  result: Parameters<typeof getResolutionOutcomeAuthoringLabel>[0],
  outcomeIndex: number,
  headingId: string,
): FormItem[] {
  return [
    {
      kind: 'group',
      id: headingId,
      heading: { label: getResolutionOutcomeAuthoringLabel(result) },
      chrome: { variant: 'panel' },
      fields: [
        {
          kind: 'slot',
          composition: 'content',
          name: '_outcomeApplicationStatus',
          render: () => createElement(SpellOutcomeApplicationStatus, { outcomeIndex }),
        },
        spellOutcomeEffectsArray(outcomeIndex),
      ],
    },
  ]
}

export type SpellResolutionOutcomeGroupBodyProps = {
  headingId: string
  result: Parameters<typeof getResolutionOutcomeAuthoringLabel>[0]
  outcomeIndex: number
}

/** Expanded outcome editor with applications, add menu, and note. */
export function SpellResolutionOutcomeGroupBody({
  headingId,
  result,
  outcomeIndex,
}: SpellResolutionOutcomeGroupBodyProps) {
  return (
    <FormItems
      items={outcomeBranchBodyFormItems(result, outcomeIndex, headingId)}
      idPrefix={`resolution-outcome-${outcomeIndex}`}
      namePrefix={`${RESOLUTION_FIELD_NAME}.outcomes.${outcomeIndex}`}
    />
  )
}
