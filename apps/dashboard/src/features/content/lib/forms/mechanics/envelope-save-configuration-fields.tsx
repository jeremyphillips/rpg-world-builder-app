import type { FormItem } from '@rpg/ui/form'
import type { ReactNode } from 'react'

import { saveAbilityField } from './save-ability-field'
import { abilitySourceKindDependent } from './ability-source-dependent-field'
import { buildSaveMethodDcSourceKindOptions } from './ability-source-kind-field'
import { fixedSaveDcField, fixedSaveDcVisibleWhen } from './fixed-save-dc-field'
import {
  SAVING_THROW_CONFIGURATION_LEGEND,
  SAVING_THROW_DC_SOURCE_LABEL,
  SAVING_THROW_SPELLCASTING_HINT,
} from './saving-throw-field-copy'
import {
  MONSTER_SAVE_DC_ABILITY_LABEL,
  MONSTER_SAVE_DC_PROFICIENCY_LABEL,
} from '../../../monsters/lib/monster-form-labels'
import { MonsterActionCastingAbilityField } from '../../../monsters/components/form/actions/shared/casting-ability.slot'

export function envelopeSaveDcDependent(input: {
  methodPrefix: string
  currentActionId: string
  abilityLabel?: string
  proficiencyLabel?: string
  renderCastingAbility?: (options: { currentActionId: string; name: string }) => ReactNode
}): FormItem[] {
  const abilityLabel = input.abilityLabel ?? MONSTER_SAVE_DC_ABILITY_LABEL
  const proficiencyLabel = input.proficiencyLabel ?? MONSTER_SAVE_DC_PROFICIENCY_LABEL
  const dcSourceKindField = `${input.methodPrefix}.dcSource.kind`
  return [
    abilitySourceKindDependent({
      source: { prefix: `${input.methodPrefix}.dcSource`, role: 'save-dc' },
      context: { kind: 'challenge-rating' },
      casting: { currentActionId: input.currentActionId, hint: SAVING_THROW_SPELLCASTING_HINT },
      controllerLabel: SAVING_THROW_DC_SOURCE_LABEL,
      required: { controller: true },
      sourceOptions: buildSaveMethodDcSourceKindOptions(),
      abilityField: {
        label: abilityLabel,
        width: 'full',
        required: true,
      },
      abilityFields: [
        {
          type: 'switch',
          name: `${input.methodPrefix}.dcSource.proficient`,
          label: proficiencyLabel,
          labelPosition: 'inline',
          width: 'full',
        },
      ],
      renderCastingAbility: ({ casting, role }) =>
        input.renderCastingAbility ? (
          input.renderCastingAbility({
            currentActionId: casting.currentActionId,
            name: `${input.methodPrefix}.dcSource.castingAbility`,
          })
        ) : (
          <MonsterActionCastingAbilityField
            name={`${input.methodPrefix}.dcSource.castingAbility`}
            currentActionId={casting.currentActionId}
            required
            hint={casting.hint}
            preview={role}
          />
        ),
    }),
    fixedSaveDcField({
      name: `${input.methodPrefix}.dcSource.dc`,
      visibility: fixedSaveDcVisibleWhen(dcSourceKindField),
      required: true,
    }),
  ]
}

export function envelopeSaveConfigurationFields(input: {
  methodPrefix: string
  currentActionId: string
}): FormItem {
  return {
    kind: 'group',
    headingScale: 'subsection',
    heading: { label: SAVING_THROW_CONFIGURATION_LEGEND },
    separator: 'subtle',
    fields: [
      saveAbilityField({ name: `${input.methodPrefix}.ability`, width: 'full' }),
      ...envelopeSaveDcDependent({
        methodPrefix: input.methodPrefix,
        currentActionId: input.currentActionId,
      }),
    ],
  }
}
