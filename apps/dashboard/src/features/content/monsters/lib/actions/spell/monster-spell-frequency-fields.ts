import { PROFICIENCY_BONUS_TERM, REST_KIND_ENTRIES, REST_KINDS } from '@rpg/contracts'
import { combineFieldVisibilityAll, type FieldVisibility, type FormItem } from '@rpg/ui/form'
import { createElement } from 'react'

import { vocabularyFieldLabel } from '@/features/vocabulary'

import { MonsterSpellFrequencyIncompleteLimitControlSlot } from '../../../components/form/spells/spell-frequency-incomplete-limit.control.slot'
import { MonsterSpellFrequencySelectControlSlot } from '../../../components/form/spells/spell-frequency-select.control.slot'
import {
  MONSTER_LIMIT_RECHARGES_ON_LABEL,
  monsterLimitRechargesOnHint,
} from '../detail-fields/monster-action-mechanic-labels'
import { MONSTER_SPELL_FREQUENCY_LABEL } from './monster-spell-form-labels'
import { spellFrequencyIsIncomplete } from './monster-spell-frequency'

const spellFrequencyCompleteVisibility: FieldVisibility = {
  dependsOn: ['limitedUse'],
  visibleWhen: (values) => !spellFrequencyIsIncomplete(values.limitedUse),
}

const spellFrequencyIncompleteVisibility: FieldVisibility = {
  dependsOn: ['limitedUse'],
  visibleWhen: (values) => spellFrequencyIsIncomplete(values.limitedUse),
}

function limitKindVisibility(kind: 'uses' | 'recharge'): FieldVisibility {
  return {
    dependsOn: ['limitedUse', 'limitedUse.kind'],
    visibleWhen: (values) =>
      spellFrequencyIsIncomplete(values.limitedUse) && values['limitedUse.kind'] === kind,
  }
}

function incompleteUsesFixedVisibility(): FieldVisibility {
  return {
    dependsOn: ['limitedUse', 'limitedUse.kind', 'limitedUse.count.kind'],
    visibleWhen: (values) =>
      spellFrequencyIsIncomplete(values.limitedUse) &&
      values['limitedUse.kind'] === 'uses' &&
      values['limitedUse.count.kind'] === 'fixed',
  }
}

function withIncompleteVisibility(visibility: FieldVisibility): FieldVisibility {
  return combineFieldVisibilityAll(spellFrequencyIncompleteVisibility, visibility)
}

function monsterSpellFrequencyIncompleteRepairFields(): FormItem[] {
  const uses = limitKindVisibility('uses')
  const recharge = limitKindVisibility('recharge')
  return [
    {
      type: 'number',
      name: 'limitedUse.minRoll',
      label: MONSTER_LIMIT_RECHARGES_ON_LABEL,
      min: 2,
      max: 6,
      digits: 2,
      visibility: withIncompleteVisibility(recharge),
      hint: {
        resolve: {
          dependsOn: ['limitedUse.minRoll'],
          hintWhen: (values) => monsterLimitRechargesOnHint(values['limitedUse.minRoll']),
        },
      },
    },
    {
      kind: 'row',
      visibility: withIncompleteVisibility(uses),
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
      visibility: withIncompleteVisibility(incompleteUsesFixedVisibility()),
    },
  ]
}

export function monsterSpellFrequencyGroupItems(): FormItem[] {
  return [
    {
      kind: 'slot',
      composition: 'control',
      name: '_spellFrequencySelect',
      boundNames: ['limitedUse'],
      heading: { label: MONSTER_SPELL_FREQUENCY_LABEL },
      visibility: spellFrequencyCompleteVisibility,
      render: ({ namePrefix }) =>
        createElement(MonsterSpellFrequencySelectControlSlot, { namePrefix }),
    },
    {
      kind: 'slot',
      composition: 'control',
      name: '_spellFrequencyIncompleteLimit',
      boundNames: ['limitedUse'],
      heading: { label: 'Limit' },
      visibility: spellFrequencyIncompleteVisibility,
      render: ({ namePrefix }) =>
        createElement(MonsterSpellFrequencyIncompleteLimitControlSlot, { namePrefix }),
    },
    ...monsterSpellFrequencyIncompleteRepairFields(),
  ]
}
