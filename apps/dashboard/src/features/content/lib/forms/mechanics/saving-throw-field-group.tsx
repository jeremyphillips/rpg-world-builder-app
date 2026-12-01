/* eslint-disable react-refresh/only-export-components -- group builder and shared copy share module */
import { DEFAULT_FIXED_SAVE_DC } from '@rpg/contracts'
import type { GroupConfig } from '@rpg/ui/form'
import type { ReactNode } from 'react'

import { proseSaveConfigurationFields } from './prose-save-configuration-fields'
import {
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

const PROSE_SAVE_METHOD_PREFIX = 'savingThrow.method'

/** Shared optional saving-throw group. Callers pass the spellcasting ability control. */
export function savingThrowFieldGroup(input: {
  renderCastingAbility: () => ReactNode
  currentActionId?: string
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
      seedWhen: () => ({
        method: {
          kind: 'saving-throw',
          ability: 'dex',
          dcSource: { kind: 'fixed', dc: DEFAULT_FIXED_SAVE_DC },
        },
      }),
    },
    fields: [
      proseSaveConfigurationFields({
        methodPrefix: PROSE_SAVE_METHOD_PREFIX,
        currentActionId: input.currentActionId ?? '',
        renderCastingAbility: input.renderCastingAbility,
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
