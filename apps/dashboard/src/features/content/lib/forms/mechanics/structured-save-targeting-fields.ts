import type { FieldVisibility, FormHeadingScale, FormItem } from '@rpg/ui/form'

import { buildActiveCreatureTypeFieldOptions } from '@/features/vocabulary'

import type { ContentFormCtx } from '../registry/content-form-registry'
import { areaGeometryFormFields } from '../fields/area-geometry-form-fields'
import {
  resolutionOccupantRequirementsFields,
  resolutionTargetAuthoringFields,
} from '../fields/resolution-target-authoring-fields'
import {
  STRUCTURED_SAVE_AREA_FROM_SELF_LABEL,
  STRUCTURED_SAVE_AREA_OCCUPANT_REQUIREMENTS_HINT,
  STRUCTURED_SAVE_SELECTED_TARGETS_LABEL,
  STRUCTURED_SAVE_TARGETING_DESCRIPTION,
  STRUCTURED_SAVE_TARGETING_LEGEND,
  STRUCTURED_SAVE_TARGETING_MODE_LABEL,
} from './structured-save-targeting-copy'

export type StructuredSaveAreaMode = 'segmented' | 'areaFromSelf'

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

/** Targeting + area for structured saves — segmented (targets vs area) or fixed area-from-self. */
export function structuredSaveTargetingFields(input: {
  ctx: ContentFormCtx
  areaMode: StructuredSaveAreaMode
  /** Form path prefix for resolution fields (`resolution` on actions, `save` on trait presets). */
  resolutionPrefix?: string
  headingScale?: FormHeadingScale
  includeOccupantRequirements?: boolean
  areaHeadingLabel?: string
  shapeHint?: string
}): FormItem[] {
  const resolutionPrefix = input.resolutionPrefix ?? 'resolution'
  const areaHeadingLabel = input.areaHeadingLabel ?? STRUCTURED_SAVE_AREA_FROM_SELF_LABEL
  const shapeHint = input.shapeHint ?? 'Area measured from the creature.'

  if (input.areaMode === 'areaFromSelf') {
    const creatureTypeOptions = buildActiveCreatureTypeFieldOptions(
      input.ctx.creatureTypeVocabulary,
    )
    return [
      ...areaGeometryFormFields({
        fieldPrefix: `${resolutionPrefix}.areaOfEffect`,
        headingLabel: areaHeadingLabel,
        headingScale: input.headingScale,
        shapeHint,
        includeExplicitNoneOption: false,
        shapeRequired: true,
      }),
      ...(input.includeOccupantRequirements
        ? resolutionOccupantRequirementsFields({
            requirementsPath: `${resolutionPrefix}.occupantRequirements`,
            creatureTypeOptions,
            hint: STRUCTURED_SAVE_AREA_OCCUPANT_REQUIREMENTS_HINT,
            fieldsOnly: true,
            requirementsFieldChrome: { variant: 'panel', emphasis: 'faint' },
          })
        : []),
    ]
  }

  const selectionModeField = `${resolutionPrefix}.selectionMode`
  const selfMode = whenFieldEquals(selectionModeField, 'self')
  const targetsMode = whenFieldEquals(selectionModeField, 'targets')
  const creatureTypeOptions = buildActiveCreatureTypeFieldOptions(input.ctx.creatureTypeVocabulary)

  return [
    {
      kind: 'group',
      heading: {
        label: STRUCTURED_SAVE_TARGETING_LEGEND,
        hint: STRUCTURED_SAVE_TARGETING_DESCRIPTION,
      },
      fieldChrome: { variant: 'panel', elevation: 'canvas' },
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
                shapeHint: 'Area measured from the monster.',
                visibility: selfMode,
                includeExplicitNoneOption: false,
                fieldsOnly: true,
              }),
              ...resolutionTargetAuthoringFields({
                prefix: `${resolutionPrefix}.target`,
                visibility: targetsMode,
                creatureTypeOptions,
                includeProximityKindSelect: false,
                requirementsFieldChrome: { variant: 'panel', emphasis: 'faint' },
              }),
              ...resolutionOccupantRequirementsFields({
                requirementsPath: `${resolutionPrefix}.occupantRequirements`,
                creatureTypeOptions,
                visibility: selfMode,
                hint: STRUCTURED_SAVE_AREA_OCCUPANT_REQUIREMENTS_HINT,
                fieldsOnly: true,
                requirementsFieldChrome: { variant: 'panel', emphasis: 'faint' },
              }),
            ],
          },
        },
      ],
    },
  ]
}

export function monsterSaveAreaModeForAction(input: { familyId?: string }): StructuredSaveAreaMode {
  return input.familyId === 'breath-weapon' ? 'areaFromSelf' : 'segmented'
}
