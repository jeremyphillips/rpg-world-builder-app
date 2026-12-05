import { REST_KIND_ENTRIES, REST_KINDS, PROFICIENCY_BONUS_TERM } from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'

import { vocabularyFieldLabel } from '@/features/vocabulary'
import {
  MONSTER_LIMIT_RECHARGES_ON_LABEL,
  monsterLimitRechargesOnHint,
} from './monster-action-mechanic-labels'
function limitVisibility(kind: 'uses' | 'recharge') {
  return {
    dependsOn: ['limitedUse.kind'],
    visibleWhen: (values: Record<string, unknown>) => values['limitedUse.kind'] === kind,
  }
}

function limitedUseDependentsVisible(): {
  dependsOn: string[]
  visibleWhen: (values: Record<string, unknown>) => boolean
} {
  return {
    dependsOn: ['limitedUse.kind'],
    visibleWhen: (values) =>
      values['limitedUse.kind'] === 'uses' || values['limitedUse.kind'] === 'recharge',
  }
}

export function monsterActionLimitedUseFields(options?: { addDisabled?: boolean }): FormItem[] {
  const uses = limitVisibility('uses')
  const recharge = limitVisibility('recharge')
  const fixed = {
    dependsOn: ['limitedUse.kind', 'limitedUse.count.kind'],
    visibleWhen: (values: Record<string, unknown>) =>
      values['limitedUse.kind'] === 'uses' && values['limitedUse.count.kind'] === 'fixed',
  }
  return [
    {
      kind: 'dependent',
      controller: {
        type: 'select',
        name: 'limitedUse.kind',
        label: 'Limit',
        placeholder: 'No limit',
        optionalDisclosure: {
          intent: 'add',
          actionSubject: 'limit',
          ...(options?.addDisabled ? { addDisabled: true } : {}),
        },
        options: [
          { value: 'uses', label: 'Uses' },
          { value: 'recharge', label: 'Recharge' },
        ],
      },
      dependents: {
        chrome: 'none',
        visibility: limitedUseDependentsVisible(),
        fields: [
          {
            type: 'number',
            name: 'limitedUse.minRoll',
            label: MONSTER_LIMIT_RECHARGES_ON_LABEL,
            labelPosition: 'settings',
            min: 2,
            max: 6,
            digits: 2,
            visibility: recharge,
            hint: {
              resolve: {
                dependsOn: ['limitedUse.minRoll'],
                hintWhen: (values) => monsterLimitRechargesOnHint(values['limitedUse.minRoll']),
              },
            },
          },
          {
            kind: 'row',
            visibility: uses,
            fields: [
              {
                type: 'select',
                name: 'limitedUse.count.kind',
                label: 'Count',
                placeholder: 'Choose',
                width: '1/2',
                options: [
                  { value: 'fixed', label: 'Fixed number' },
                  {
                    value: 'proficiency-bonus',
                    label: vocabularyFieldLabel(PROFICIENCY_BONUS_TERM),
                  },
                ],
              },
              {
                type: 'select',
                name: 'limitedUse.recovery.minimumRest',
                label: 'Recovers on',
                placeholder: 'Choose',
                width: '1/2',
                options: REST_KINDS.map((id) => ({
                  value: id,
                  label: REST_KIND_ENTRIES[id].label,
                })),
              },
            ],
          },
          {
            type: 'number',
            name: 'limitedUse.count.value',
            label: 'Uses',
            min: 1,
            digits: 2,
            control: 'stepper',
            visibility: fixed,
          },
        ],
      },
    },
  ]
}
