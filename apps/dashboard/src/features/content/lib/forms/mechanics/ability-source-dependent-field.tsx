/* eslint-disable react-refresh/only-export-components -- form group builder exports helpers */
import type { AbilityPreviewContextAdapter } from '@rpg/contracts'
import { combineFieldVisibilityAll } from '@rpg/ui/form'
import type {
  FieldConfig,
  FieldOption,
  FieldSeparator,
  FieldVisibility,
  FormHeadingScale,
  FormItem,
  SelectFieldConfig,
  SwitchFieldConfig,
} from '@rpg/ui/form'
import type { ReactNode } from 'react'

import { ABILITY_SOURCE_PROFICIENCY_DEFAULT } from '@rpg/contracts'
import type { AbilitySourcePreviewRole } from '@/lib/forms/project-ability-preview'

import {
  abilitySourceKindField,
  buildComputedAbilitySourceKindOptions,
} from './ability-source-kind-field'
import { AbilitySourcePreviewAbilityField } from './ability-preview-field'
import { AbilitySourceProficiencyPersistField } from './ability-source-proficiency-persist-field'
import { AbilitySourceProficiencySwitchField } from './ability-source-proficiency-switch-field'

export type AbilitySourceCastingInput = {
  currentActionId: string
  onBlocked?: (message: string) => void
  profile?: 'primary' | 'shared'
  hint?: string
}

export type AbilitySourceDescriptor = {
  prefix: string
  role: AbilitySourcePreviewRole
}

export type AbilitySourceAbilityFieldConfig = {
  label?: string
  placeholder?: string
  required?: boolean
  width?: 'auto' | 'full' | '1/2' | '1/3' | '2/3'
}

export type AbilitySourceDependentInput = {
  source: AbilitySourceDescriptor
  context: AbilityPreviewContextAdapter
  casting: AbilitySourceCastingInput
  controllerLabel: string
  /** Proficiency switch and other ability-branch fields besides the shared preview select. */
  abilityFields: FormItem[]
  abilityField?: AbilitySourceAbilityFieldConfig
  controllerVariant?: 'select' | 'segmentedControl'
  dependentsChrome?: 'none'
  required?: { controller?: boolean }
  sectionLegend?: { headingScale?: FormHeadingScale; separator?: FieldSeparator }
  sourceOptions?: FieldOption[]
  sourceHint?: SelectFieldConfig['hint']
  renderCastingAbility: (options: {
    sourceFieldPrefix: string
    namePrefix?: string
    role: AbilitySourcePreviewRole
    casting: AbilitySourceCastingInput
  }) => ReactNode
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

function proficiencySwitchPresentationField(
  field: SwitchFieldConfig,
  branch: FieldVisibility,
): FormItem {
  return {
    kind: 'slot',
    name: field.name,
    boundNames: [field.name],
    visibility: branch,
    render: ({ namePrefix }) => (
      <AbilitySourceProficiencySwitchField
        name={namePrefix ? `${namePrefix}.${field.name}` : field.name}
        label={field.label}
        hint={field.hint}
        labelPosition={field.labelPosition}
        labelVisibility={field.labelVisibility}
        width={field.width}
      />
    ),
  }
}

function mapAbilitySourceProficiencyFields(
  item: FormItem,
  abilityBranch: FieldVisibility,
): FormItem {
  if ('type' in item && item.type === 'switch' && item.name.endsWith('.proficient')) {
    return proficiencySwitchPresentationField(item, abilityBranch)
  }
  if (item.kind === 'group') {
    return {
      ...item,
      fields: item.fields.map((child) => mapAbilitySourceProficiencyFields(child, abilityBranch)),
    }
  }
  return mergeFormItemVisibility(item, abilityBranch)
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
    assignOnValueChange: {
      siblingName: `${input.source.prefix}.proficient`,
      whenValue: 'ability',
      assignValue: ABILITY_SOURCE_PROFICIENCY_DEFAULT,
      skipWhenSiblingIsBoolean: true,
    },
  })
}

function buildAbilityPreviewField(
  input: AbilitySourceDependentInput,
  abilityBranch: FieldVisibility,
): FormItem {
  const { prefix } = input.source
  const abilityConfig = input.abilityField ?? {}
  return {
    kind: 'slot',
    name: `${prefix}.ability`,
    boundNames: [`${prefix}.ability`],
    visibility: abilityBranch,
    render: ({ namePrefix }) => (
      <AbilitySourcePreviewAbilityField
        name={namePrefix ? `${namePrefix}.${prefix}.ability` : `${prefix}.ability`}
        proficientName={namePrefix ? `${namePrefix}.${prefix}.proficient` : `${prefix}.proficient`}
        role={input.source.role}
        context={input.context}
        label={abilityConfig.label}
        placeholder={abilityConfig.placeholder}
        required={abilityConfig.required}
        width={abilityConfig.width}
      />
    ),
  }
}

function buildAbilitySourceDependent(
  input: AbilitySourceDependentInput,
  controller: FieldConfig,
  kindName: string,
  sourceOptions: FieldOption[],
): FormItem {
  const sourceFieldPrefix = input.source.prefix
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
        {
          kind: 'slot',
          name: `${sourceFieldPrefix}.__proficiencyPersist`,
          boundNames: [`${sourceFieldPrefix}.proficient`],
          render: ({ namePrefix }) => (
            <AbilitySourceProficiencyPersistField
              name={
                namePrefix
                  ? `${namePrefix}.${sourceFieldPrefix}.proficient`
                  : `${sourceFieldPrefix}.proficient`
              }
            />
          ),
        },
        buildAbilityPreviewField(input, abilityBranch),
        ...input.abilityFields.map((field) =>
          mapAbilitySourceProficiencyFields(field, abilityBranch),
        ),
        mergeFormItemVisibility(
          {
            kind: 'slot',
            name: `${sourceFieldPrefix}.castingAbility`,
            boundNames: [`${sourceFieldPrefix}.castingAbility`],
            render: ({ namePrefix }) =>
              input.renderCastingAbility({
                sourceFieldPrefix,
                namePrefix,
                role: input.source.role,
                casting: input.casting,
              }),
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
 * Composes ability-source kind control with a shared preview ability field, proficiency fields, and a host casting slot.
 * Custom `sourceOptions` must list the same `value` keys shown in ability and spellcasting branches.
 */
export function abilitySourceKindDependent(input: AbilitySourceDependentInput): FormItem {
  const kindName = `${input.source.prefix}.kind`
  const sourceOptions = input.sourceOptions ?? buildComputedAbilitySourceKindOptions()
  const useSectionLegend = input.sectionLegend != null
  const controller = buildAbilitySourceController(input, kindName, sourceOptions, useSectionLegend)
  const dependent = buildAbilitySourceDependent(input, controller, kindName, sourceOptions)
  return wrapAbilitySourceSectionLegend(input, dependent)
}
