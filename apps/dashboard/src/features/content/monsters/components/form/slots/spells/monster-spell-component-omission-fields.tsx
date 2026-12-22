import type { FormItem } from '@rpg/ui/form'

import { MONSTER_SPELL_COMPONENT_OMISSION_HINT } from '../../../../lib/actions/spell/monster-spell-form-labels'

import { MonsterSpellComponentOmissionCheckboxControlSlot } from './component-requirements.slot'

export function monsterSpellComponentOmissionFields(boundName = 'omittedComponents'): FormItem[] {
  return [
    {
      kind: 'display',
      id: 'monster-spell-component-omission-hint',
      content: {
        variant: 'text',
        text: MONSTER_SPELL_COMPONENT_OMISSION_HINT,
        role: 'caption',
      },
    },
    {
      kind: 'slot',
      composition: 'control',
      name: '_omittedSpellComponents',
      boundNames: [boundName],
      render: (ctx) => (
        <MonsterSpellComponentOmissionCheckboxControlSlot
          namePrefix={ctx.namePrefix}
          boundName={boundName}
        />
      ),
    },
  ]
}
