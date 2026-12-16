import { createElement } from 'react'
import { getResolutionOutcomeAuthoringLabel } from '@rpg/contracts'
import { Button, Text, emptyStateWellSupportingClasses } from '@rpg/ui'
import { FormItems, FormRhythmStack, type FormItem } from '@rpg/ui/form'

import { RESOLUTION_SECTION_LABELS } from '../../lib/form/resolution-form-labels'
import { RESOLUTION_FIELD_NAME } from '../../lib/form/resolution-form-values'

function collapsedMissFormItems(
  result: Parameters<typeof getResolutionOutcomeAuthoringLabel>[0],
  headingId: string,
  onExpand: () => void,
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
          name: '_collapsedMissOutcomeGate',
          render: () =>
            createElement(
              FormRhythmStack,
              null,
              createElement(
                Text,
                { as: 'p', className: emptyStateWellSupportingClasses },
                RESOLUTION_SECTION_LABELS.outcomeEmptySummary,
              ),
              createElement(
                Button,
                {
                  type: 'button',
                  variant: 'outline',
                  size: 'sm',
                  onClick: onExpand,
                },
                RESOLUTION_SECTION_LABELS.configureMissOutcome,
              ),
            ),
        },
      ],
    },
  ]
}

export type SpellResolutionOutcomeCollapsedMissProps = {
  headingId: string
  result: Parameters<typeof getResolutionOutcomeAuthoringLabel>[0]
  outcomeIndex: number
  onExpand: () => void
}

/** Collapsed placeholder for an empty miss outcome branch. */
export function SpellResolutionOutcomeCollapsedMiss({
  headingId,
  result,
  outcomeIndex,
  onExpand,
}: SpellResolutionOutcomeCollapsedMissProps) {
  return (
    <FormItems
      items={collapsedMissFormItems(result, headingId, onExpand)}
      idPrefix={`resolution-outcome-${outcomeIndex}`}
      namePrefix={`${RESOLUTION_FIELD_NAME}.outcomes.${outcomeIndex}`}
    />
  )
}
