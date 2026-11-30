/* eslint-disable react-refresh/only-export-components -- form group builder exports helpers */
import { combineFieldVisibilityAll } from '@rpg/ui/form'
import type {
  FieldConfig,
  FieldOption,
  FieldSeparator,
  FieldVisibility,
  FormHeadingScale,
  FormItem,
  SelectFieldConfig,
} from '@rpg/ui/form'
import type { ReactNode } from 'react'

import {
  abilitySourceKindField,
  buildComputedAbilitySourceKindOptions,
} from './ability-source-kind-field'

export type AbilitySourceDependentInput = {
  /** Qualified prefix for source fields, e.g. `dcSource` or `bonusSource`. */
  sourceFieldPrefix: string
  controllerLabel: string
  abilityFields: FormItem[]
  controllerVariant?: 'select' | 'segmentedControl'
  dependentsChrome?: 'none'
  required?: { controller?: boolean }
  sectionLegend?: { headingScale?: FormHeadingScale; separator?: FieldSeparator }
  sourceOptions?: FieldOption[]
  sourceHint?: SelectFieldConfig['hint']
  /**
   * Casting ability stays a host `slot` — action lists and shared entries resolve in
   * monster `MonsterActionCastingAbilityField`; mechanics supplies paths and branch visibility only.
   */
  renderCastingAbility: (options: { sourceFieldPrefix: string }) => ReactNode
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

function mergeFormItemVisibility(item: FormItem, branch: FieldVisibility): FormItem {
  if ('visibility' in item && item.visibility) {
    return {
      ...item,
      visibility: combineFieldVisibilityAll(item.visibility, branch),
    }
  }
  return { ...item, visibility: branch }
}

function sourceKindValues(options: FieldOption[]): string[] {
  return options.map((option) => option.value)
}

function buildAbilitySourceController(
  input: AbilitySourceDependentInput,
  kindName: string,
  sourceOptions: FieldOption[],
  useSectionLegend: boolean,
): FieldConfig {
  return abilitySourceKindField({
    name: kindName,
    label: input.controllerLabel,
    variant: input.controllerVariant,
    options: sourceOptions,
    labelVisibility: useSectionLegend ? 'srOnly' : undefined,
    hint: !useSectionLegend ? input.sourceHint : undefined,
    required: input.required?.controller,
  })
}

function buildAbilitySourceDependent(
  input: AbilitySourceDependentInput,
  controller: FieldConfig,
  kindName: string,
  sourceOptions: FieldOption[],
): FormItem {
  const abilityBranch = whenFieldEquals(kindName, 'ability')
  const spellBranch = whenFieldEquals(kindName, 'spellcasting')
  const kindValues = sourceKindValues(sourceOptions)
  return {
    kind: 'dependent',
    controller,
    dependents: {
      ...(input.dependentsChrome ? { chrome: input.dependentsChrome } : {}),
      visibility: whenFieldIsOneOf(kindName, kindValues),
      fields: [
        ...input.abilityFields.map((field) => mergeFormItemVisibility(field, abilityBranch)),
        mergeFormItemVisibility(
          {
            kind: 'slot',
            name: `${input.sourceFieldPrefix}.castingAbility`,
            boundNames: [`${input.sourceFieldPrefix}.castingAbility`],
            render: () =>
              input.renderCastingAbility({ sourceFieldPrefix: input.sourceFieldPrefix }),
          },
          spellBranch,
        ),
      ],
    },
  }
}

function wrapAbilitySourceSectionLegend(
  input: AbilitySourceDependentInput,
  dependent: FormItem,
): FormItem {
  const sectionLegend = input.sectionLegend
  if (!sectionLegend) return dependent
  return {
    kind: 'group',
    headingScale: sectionLegend.headingScale ?? 'subsection',
    heading: {
      label: input.controllerLabel,
      ...(input.sourceHint ? { hint: input.sourceHint } : {}),
    },
    ...(sectionLegend.separator ? { separator: sectionLegend.separator } : {}),
    fields: [dependent],
  }
}

/**
 * Composes ability-source kind control with ability-branch fields and a host casting-ability slot.
 * Custom `sourceOptions` must list the same `value` keys shown in ability and spellcasting branches.
 */
export function abilitySourceKindDependent(input: AbilitySourceDependentInput): FormItem {
  const kindName = `${input.sourceFieldPrefix}.kind`
  const sourceOptions = input.sourceOptions ?? buildComputedAbilitySourceKindOptions()
  const useSectionLegend = input.sectionLegend != null
  const controller = buildAbilitySourceController(input, kindName, sourceOptions, useSectionLegend)
  const dependent = buildAbilitySourceDependent(input, controller, kindName, sourceOptions)
  return wrapAbilitySourceSectionLegend(input, dependent)
}
