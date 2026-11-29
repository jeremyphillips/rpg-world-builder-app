/* eslint-disable react-refresh/only-export-components -- form group builder exports helpers */
import type {
  FieldConfig,
  FieldSeparator,
  FieldVisibility,
  FormHeadingScale,
  FormItem,
  SelectFieldConfig,
} from '@rpg/ui/form'
import type { ReactNode } from 'react'

import {
  MONSTER_ABILITY_SOURCE_KIND_ABILITY_LABEL,
  MONSTER_ABILITY_SOURCE_KIND_SPELL_LABEL,
} from '@/features/content/monsters/lib/monster-form-labels'

export type MonsterAbilitySourcePath = 'bonusSource' | 'dcSource'

export type MonsterAbilitySourceRequiredMarks = {
  controller?: boolean
  ability?: boolean
  castingAbility?: boolean
}

export type MonsterAbilitySourceDependentInput = {
  sourcePath: MonsterAbilitySourcePath
  namePrefix: string
  controllerLabel: string
  abilityFields: FormItem[]
  controllerVariant?: 'select' | 'segmentedControl'
  dependentsChrome?: 'none'
  required?: MonsterAbilitySourceRequiredMarks
  sectionLegend?: { headingScale?: FormHeadingScale; separator?: FieldSeparator }
  spellcastingHint?: string
  currentActionId?: string
  sourceOptions?: { value: string; label: string }[]
  sourceHint?: SelectFieldConfig['hint']
  renderCastingAbility: (options: {
    name: string
    sourcePath: MonsterAbilitySourcePath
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

function defaultMonsterAbilitySourceOptions() {
  return [
    { value: 'ability', label: MONSTER_ABILITY_SOURCE_KIND_ABILITY_LABEL },
    { value: 'spellcasting', label: MONSTER_ABILITY_SOURCE_KIND_SPELL_LABEL },
  ]
}

function buildMonsterAbilitySourceController(
  input: MonsterAbilitySourceDependentInput,
  kindName: string,
  sourceOptions: { value: string; label: string }[],
  useSectionLegend: boolean,
): FieldConfig {
  const required = input.required?.controller ? { required: true as const } : {}
  if (input.controllerVariant === 'segmentedControl') {
    return {
      type: 'segmentedControl',
      name: kindName,
      label: input.controllerLabel,
      labelVisibility: useSectionLegend ? 'srOnly' : undefined,
      options: sourceOptions,
      fullWidth: true,
      ...required,
    }
  }
  return {
    type: 'select',
    name: kindName,
    label: input.controllerLabel,
    placeholder: 'Choose',
    options: sourceOptions,
    ...(!useSectionLegend && input.sourceHint ? { hint: input.sourceHint } : {}),
    ...required,
  }
}

function buildMonsterAbilitySourceDependent(
  input: MonsterAbilitySourceDependentInput,
  controller: FieldConfig,
): FormItem {
  const kindName = `${input.sourcePath}.kind`
  const abilityBranch = whenFieldEquals(kindName, 'ability')
  const spellBranch = whenFieldEquals(kindName, 'spellcasting')
  const castingAbilityName = `${input.namePrefix}.${input.sourcePath}.castingAbility`
  return {
    kind: 'dependent',
    controller,
    dependents: {
      ...(input.dependentsChrome ? { chrome: input.dependentsChrome } : {}),
      visibility: whenFieldIsOneOf(kindName, ['ability', 'spellcasting']),
      fields: [
        ...input.abilityFields.map((field) => ({ ...field, visibility: abilityBranch })),
        {
          kind: 'slot',
          name: `${input.sourcePath}.castingAbility`,
          boundNames: [`${input.sourcePath}.castingAbility`],
          visibility: spellBranch,
          render: () =>
            input.renderCastingAbility({
              name: castingAbilityName,
              sourcePath: input.sourcePath,
            }),
        },
      ],
    },
  }
}

function wrapMonsterAbilitySourceSectionLegend(
  input: MonsterAbilitySourceDependentInput,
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

export function monsterAbilitySourceDependent(input: MonsterAbilitySourceDependentInput): FormItem {
  const kindName = `${input.sourcePath}.kind`
  const sourceOptions = input.sourceOptions ?? defaultMonsterAbilitySourceOptions()
  const useSectionLegend = input.sectionLegend != null
  const controller = buildMonsterAbilitySourceController(
    input,
    kindName,
    sourceOptions,
    useSectionLegend,
  )
  const dependent = buildMonsterAbilitySourceDependent(input, controller)
  return wrapMonsterAbilitySourceSectionLegend(input, dependent)
}
