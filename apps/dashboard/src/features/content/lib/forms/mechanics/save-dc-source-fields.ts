import {
  ABILITY_CALCULATION_PROFICIENCY_DEFAULT,
  CREATURE_AUTHORING_DC_MODES,
  type SaveMethodDcSourceKind,
} from '@rpg/contracts'
import { combineFieldVisibilityAll, type FieldVisibility, type FormItem } from '@rpg/ui/form'

import { MONSTER_SAVE_DC_ABILITY_LABEL } from '../../../monsters/lib/monster-form-labels'
import type { AbilityReferencePreviewContext } from './ability-reference-form-slice'
import type { AbilityReferencePolicy } from './compose-envelope-save-authoring-fields'
import { abilityCalculationFields } from './ability-calculation-fields'
import {
  abilitySourceKindField,
  buildSaveMethodDcSourceKindOptions,
} from './ability-source-kind-field'
import { fixedSaveDcField, fixedSaveDcVisibleWhen } from './fixed-save-dc-field'
import { SAVING_THROW_DC_SOURCE_LABEL } from './saving-throw-field-copy'

function whenKindEquals(kindField: string, kind: SaveMethodDcSourceKind): FieldVisibility {
  return {
    dependsOn: [kindField],
    visibleWhen: (values) => values[kindField] === kind,
  }
}

function withVisibility(item: FormItem, visibility: FieldVisibility): FormItem {
  if ('visibility' in item && item.visibility) {
    return {
      ...item,
      visibility: combineFieldVisibilityAll(item.visibility, visibility),
    }
  }
  return { ...item, visibility }
}

export function saveDcSourceFields(input: {
  modes?: readonly SaveMethodDcSourceKind[]
  methodPrefix: string
  currentActionId: string
  abilityReferencePolicy: AbilityReferencePolicy
  abilityLabel?: string
  previewContext?: AbilityReferencePreviewContext
}): FormItem[] {
  const modes = input.modes ?? CREATURE_AUTHORING_DC_MODES
  const abilityLabel = input.abilityLabel ?? MONSTER_SAVE_DC_ABILITY_LABEL
  const previewContext = input.previewContext ?? { kind: 'challenge-rating' }
  const kindField = `${input.methodPrefix}.dcSource.kind`

  const calculationFields = abilityCalculationFields({
    prefix: `${input.methodPrefix}.dcSource`,
    role: 'save-dc',
    layout: 'save-dc',
    currentActionId: input.currentActionId,
    referencePolicy: input.abilityReferencePolicy,
    abilityLabel,
    context: previewContext,
  }).map((field) => withVisibility(field, whenKindEquals(kindField, 'ability')))

  const fixedField = fixedSaveDcField({
    name: `${input.methodPrefix}.dcSource.dc`,
    visibility: fixedSaveDcVisibleWhen(kindField),
    required: true,
  })

  if (modes.length === 1) {
    const only = modes[0]
    if (only === 'ability') {
      return abilityCalculationFields({
        prefix: `${input.methodPrefix}.dcSource`,
        role: 'save-dc',
        layout: 'save-dc',
        currentActionId: input.currentActionId,
        referencePolicy: input.abilityReferencePolicy,
        abilityLabel,
        context: previewContext,
      })
    }
    if (only === 'fixed') return [fixedField]
    return []
  }

  const controller = abilitySourceKindField({
    name: kindField,
    label: SAVING_THROW_DC_SOURCE_LABEL,
    options: buildSaveMethodDcSourceKindOptions(modes),
    required: true,
    assignOnValueChange: {
      siblingName: `${input.methodPrefix}.dcSource.proficient`,
      whenValue: 'ability',
      assignValue: ABILITY_CALCULATION_PROFICIENCY_DEFAULT,
      skipWhenSiblingIsBoolean: true,
      clearSiblingNamesWhen: [
        {
          whenValue: 'fixed',
          names: [
            `${input.methodPrefix}.dcSource.reference`,
            `${input.methodPrefix}.dcSource.proficient`,
          ],
        },
        {
          whenValue: 'ability',
          names: [`${input.methodPrefix}.dcSource.dc`],
        },
      ],
    },
  })

  return [
    {
      kind: 'dependent',
      controller,
      dependents: {
        visibility: {
          dependsOn: [kindField],
          visibleWhen: (values) =>
            typeof values[kindField] === 'string' &&
            (modes as readonly string[]).includes(values[kindField] as string),
        },
        fields: [...calculationFields, fixedField],
      },
    },
  ]
}
