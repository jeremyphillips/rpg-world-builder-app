import type { FormItem, GroupConfig } from '@rpg/ui/form'

import { monsterSpellComponentOmissionFields } from '../../../components/form/slots/spells/monster-spell-component-omission-fields'
import {
  MONSTER_SPELL_COMPONENT_OMISSION_LABEL,
  MONSTER_SPELL_COMPONENT_OMISSION_REMOVE_LABEL,
} from './monster-spell-form-labels'

export function monsterSpellComponentRequirementsField(name = 'omittedComponents'): FormItem {
  const group: GroupConfig = {
    kind: 'group',
    name,
    heading: { label: MONSTER_SPELL_COMPONENT_OMISSION_LABEL },
    headingScale: 'field',
    optionalDisclosure: {
      intent: 'add',
      addLabel: MONSTER_SPELL_COMPONENT_OMISSION_LABEL,
      removeLabel: MONSTER_SPELL_COMPONENT_OMISSION_REMOVE_LABEL,
      expandWhenPopulated: true,
      clearPaths: [name],
    },
    fields: monsterSpellComponentOmissionFields(name),
  }
  return group
}
