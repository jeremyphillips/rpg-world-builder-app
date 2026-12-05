import { createElement } from 'react'
import { getResolutionOutcomeAuthoringLabel } from '@rpg/contracts'
import { Heading, Panel } from '@rpg/ui'
import { FormItems, type FormItem } from '@rpg/ui/form'

import { outcomeBranchBodyFields } from '../../lib/form/resolution-outcome-form-fields'
import { RESOLUTION_FIELD_NAME } from '../../lib/form/resolution-form-values'
import { SpellOutcomeApplicationStatus } from './spell-outcome-application-status'

function outcomeBranchBodyFormItems(outcomeIndex: number): FormItem[] {
  const [bodyGroup] = outcomeBranchBodyFields(outcomeIndex, true)
  if (bodyGroup?.kind !== 'group') return outcomeBranchBodyFields(outcomeIndex, true)

  return [
    {
      kind: 'group',
      fields: [
        {
          kind: 'slot',
          name: '_outcomeApplicationStatus',
          render: () => createElement(SpellOutcomeApplicationStatus, { outcomeIndex }),
        },
        ...bodyGroup.fields,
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
    <Panel
      tone="faint"
      density="comfortable"
      className="flex flex-col gap-3"
      aria-labelledby={headingId}
    >
      <Heading variant="group" as="h3" id={headingId}>
        {getResolutionOutcomeAuthoringLabel(result)}
      </Heading>

      <FormItems
        items={outcomeBranchBodyFormItems(outcomeIndex)}
        idPrefix={`resolution-outcome-${outcomeIndex}`}
        namePrefix={`${RESOLUTION_FIELD_NAME}.outcomes.${outcomeIndex}`}
      />
    </Panel>
  )
}
