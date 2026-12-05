import type { SaveTargetingBinding } from '@rpg/contracts'
import type { FieldVisibility, FormHeadingScale, FormItem } from '@rpg/ui/form'

import { buildActiveCreatureTypeFieldOptions } from '@/features/vocabulary'

import type { ContentFormCtx } from '../../registry/content-form-registry'
import { areaGeometryFormFields } from '../../fields/resolution/area-geometry-form-fields'
import {
  resolutionOccupantRequirementsFields,
  resolutionTargetAuthoringFields,
  type ResolutionRequirementsAuthoringOptions,
} from '../../fields/resolution/resolution-target-authoring-fields'
import {
  STRUCTURED_SAVE_ADD_RESTRICTION_LABEL,
  STRUCTURED_SAVE_ADD_TARGET_RESTRICTIONS_LABEL,
  STRUCTURED_SAVE_AREA_FROM_SELF_LABEL,
  STRUCTURED_SAVE_REMOVE_TARGET_RESTRICTIONS_LABEL,
  STRUCTURED_SAVE_SELECTED_TARGETS_LABEL,
  STRUCTURED_SAVE_TARGETING_DESCRIPTION,
  STRUCTURED_SAVE_TARGETING_LEGEND,
  STRUCTURED_SAVE_TARGETING_MODE_LABEL,
  STRUCTURED_SAVE_TARGET_RESTRICTIONS_LABEL,
} from './structured-save-targeting-copy'

const STRUCTURED_SAVE_SECTION_SEPARATOR = 'subtle' as const

function structuredSaveRequirementsAuthoring(
  trailingSeparator?: boolean,
): ResolutionRequirementsAuthoringOptions {
  return {
    label: STRUCTURED_SAVE_TARGET_RESTRICTIONS_LABEL,
    hint: false,
    addRowLabel: STRUCTURED_SAVE_ADD_RESTRICTION_LABEL,
    optionalDisclosure: {
      addLabel: STRUCTURED_SAVE_ADD_TARGET_RESTRICTIONS_LABEL,
      removeLabel: STRUCTURED_SAVE_REMOVE_TARGET_RESTRICTIONS_LABEL,
    },
    ...(trailingSeparator ? { trailingSeparator: STRUCTURED_SAVE_SECTION_SEPARATOR } : {}),
  }
}

function whenFieldEquals(field: string, value: string): FieldVisibility {
  return {
    dependsOn: [field],
    visibleWhen: (values) => values[field] === value,
  }
}

function whenFieldIsOneOf(field: string, allowed: readonly string[]): FieldVisibility {
  return {
    dependsOn: [field],
    visibleWhen: (values) => {
      const current = values[field]
      return typeof current === 'string' && allowed.includes(current)
    },
  }
}

/** Targeting + area for structured saves — pass a contract save targeting binding only. */
export function structuredSaveTargetingFields(input: {
  ctx: ContentFormCtx
  binding: SaveTargetingBinding
  headingScale?: FormHeadingScale
}): FormItem[] {
  const resolutionPrefix = input.binding.prefix
  const creatureTypeOptions = buildActiveCreatureTypeFieldOptions(input.ctx.creatureTypeVocabulary)

  if (input.binding.areaMode === 'areaFromSelf') {
    return [
      ...areaGeometryFormFields({
        fieldPrefix: `${resolutionPrefix}.areaOfEffect`,
        headingLabel: STRUCTURED_SAVE_AREA_FROM_SELF_LABEL,
        headingScale: input.headingScale,
        shapeHint: input.binding.areaShapeHint,
        includeExplicitNoneOption: false,
        shapeRequired: true,
      }),
      ...resolutionOccupantRequirementsFields({
        requirementsPath: `${resolutionPrefix}.occupantRequirements`,
        creatureTypeOptions,
        fieldsOnly: true,
        requirementsAuthoring: structuredSaveRequirementsAuthoring(true),
      }),
    ]
  }

  const selectionModeField = `${resolutionPrefix}.selectionMode`
  const selfMode = whenFieldEquals(selectionModeField, 'self')
  const targetsMode = whenFieldEquals(selectionModeField, 'targets')

  return [
    {
      kind: 'group',
      heading: {
        label: STRUCTURED_SAVE_TARGETING_LEGEND,
        hint: STRUCTURED_SAVE_TARGETING_DESCRIPTION,
      },
      separator: STRUCTURED_SAVE_SECTION_SEPARATOR,
      fields: [
        {
          kind: 'dependent',
          controller: {
            type: 'segmentedControl',
            name: selectionModeField,
            label: STRUCTURED_SAVE_TARGETING_MODE_LABEL,
            labelVisibility: 'srOnly',
            fullWidth: true,
            width: 'full',
            options: [
              { value: 'targets', label: STRUCTURED_SAVE_SELECTED_TARGETS_LABEL },
              { value: 'self', label: STRUCTURED_SAVE_AREA_FROM_SELF_LABEL },
            ],
            defaultValue: 'targets',
          },
          dependents: {
            chrome: 'none',
            visibility: whenFieldIsOneOf(selectionModeField, ['self', 'targets']),
            fields: [
              ...areaGeometryFormFields({
                fieldPrefix: `${resolutionPrefix}.areaOfEffect`,
                headingLabel: 'Area',
                legendVisibility: 'srOnly',
                shapeHint: input.binding.areaShapeHint,
                visibility: selfMode,
                includeExplicitNoneOption: false,
                fieldsOnly: true,
              }),
              ...resolutionTargetAuthoringFields({
                prefix: `${resolutionPrefix}.target`,
                visibility: targetsMode,
                creatureTypeOptions,
                includeProximityKindSelect: false,
                requirementsAuthoring: structuredSaveRequirementsAuthoring(false),
              }),
              ...resolutionOccupantRequirementsFields({
                requirementsPath: `${resolutionPrefix}.occupantRequirements`,
                creatureTypeOptions,
                visibility: selfMode,
                fieldsOnly: true,
                requirementsAuthoring: structuredSaveRequirementsAuthoring(false),
              }),
            ],
          },
        },
      ],
    },
  ]
}
