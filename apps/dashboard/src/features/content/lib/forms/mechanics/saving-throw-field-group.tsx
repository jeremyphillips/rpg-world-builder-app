/* eslint-disable react-refresh/only-export-components -- group builder and shared copy share module */
import type { GroupConfig } from '@rpg/ui/form'
import type { ReactNode } from 'react'

import { fixedSaveDcField, fixedSaveDcVisibleWhen } from './fixed-save-dc-field'
import { saveAbilityField } from './save-ability-field'
import { spellcastingDcSlotField } from './spellcasting-dc-slot-field'
import {
  SAVING_THROW_DC_SOURCE_LABEL,
  SAVING_THROW_DC_SOURCE_SPELLCASTING_OPTION_LABEL,
  SAVING_THROW_FAILURE_PLACEHOLDER,
  SAVING_THROW_SECTION_LEGEND,
  SAVING_THROW_SUCCESS_PLACEHOLDER,
  SAVING_THROW_TARGETS_HINT,
  SAVING_THROW_TARGETS_PLACEHOLDER,
} from './saving-throw-field-copy'

export {
  SAVING_THROW_ADD_LABEL,
  SAVING_THROW_ABILITY_HINT,
  SAVING_THROW_ABILITY_LABEL,
  SAVING_THROW_DC_SOURCE_LABEL,
  SAVING_THROW_SPELLCASTING_HINT,
  SAVING_THROW_REMOVE_LABEL,
  SAVING_THROW_SECTION_LEGEND,
} from './saving-throw-field-copy'

const DC_SOURCE_KIND_FIELD = 'savingThrow.dcSource.kind'

/** Shared optional saving-throw group. Callers pass the spellcasting ability control. */
export function savingThrowFieldGroup(input: {
  renderCastingAbility: () => ReactNode
}): GroupConfig {
  return {
    kind: 'group',
    name: 'savingThrow',
    heading: { label: SAVING_THROW_SECTION_LEGEND },
    separator: 'subtle',
    optionalDisclosure: {
      intent: 'add',
      confirmBeforeClear: {
        headline: 'Remove saving throw?',
        description: 'This will clear the saving throw you entered.',
        confirmLabel: 'Remove',
      },
    },
    fields: [
      {
        kind: 'row',
        fields: [
          saveAbilityField({ name: 'savingThrow.ability' }),
          {
            type: 'select',
            name: DC_SOURCE_KIND_FIELD,
            label: SAVING_THROW_DC_SOURCE_LABEL,
            placeholder: 'Choose',
            width: '1/2',
            required: true,
            options: [
              { value: 'fixed', label: 'Fixed' },
              { value: 'spellcasting', label: SAVING_THROW_DC_SOURCE_SPELLCASTING_OPTION_LABEL },
            ],
          },
        ],
      },
      fixedSaveDcField({
        name: 'savingThrow.dcSource.dc',
        visibility: fixedSaveDcVisibleWhen(DC_SOURCE_KIND_FIELD),
      }),
      spellcastingDcSlotField({
        slotName: 'savingThrow.dcSource.castingAbility',
        dcSourceKindFieldName: DC_SOURCE_KIND_FIELD,
        render: input.renderCastingAbility,
      }),
      {
        type: 'textarea',
        name: 'savingThrow.targets',
        label: 'Targets',
        hint: SAVING_THROW_TARGETS_HINT,
        placeholder: SAVING_THROW_TARGETS_PLACEHOLDER,
      },
      {
        type: 'textarea',
        name: 'savingThrow.failure',
        label: 'Failure',
        placeholder: SAVING_THROW_FAILURE_PLACEHOLDER,
      },
      {
        type: 'textarea',
        name: 'savingThrow.success',
        label: 'Success',
        placeholder: SAVING_THROW_SUCCESS_PLACEHOLDER,
        optionalDisclosure: { intent: 'add', actionSubject: 'success' },
      },
    ],
  }
}
