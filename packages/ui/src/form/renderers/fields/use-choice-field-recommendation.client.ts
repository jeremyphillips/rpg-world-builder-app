'use client'

import * as React from 'react'
import { useFormContext } from 'react-hook-form'

import type { FieldLayoutRecommendation } from '../../../components/field/anatomy/field-recommendation.types'
import type { FieldOption, SelectFieldOptionListItem } from '../../field-config/field-options'
import type { ChoiceFieldRecommendationConfig } from '../../field-config/choice-field-recommendation.types'
import type { FieldRecommendationResolveContext } from '../../field-config/field-dynamic.types'
import type { FieldDynamicChoiceRecommendation } from '../../recommendations/field-dynamic-choice-recommendation.types'
import { resolveDynamicChoiceRecommendation } from '../../recommendations/field-dynamic-choice-recommendation.types'
import { resolveChoiceFieldRecommendation } from '../../recommendations/resolve-choice-field-recommendation.lib'
import { useDependsOnValues } from '../../config/form-depends-on.client'

type ChoiceFieldRecommendationHost = ChoiceFieldRecommendationConfig & {
  type: 'select' | 'chips' | 'combobox'
  closedPlaceholderIntent?: 'choice' | 'add'
  recommendationResolve?: {
    dependsOn: readonly string[]
    recommendationWhen: (
      values: Record<string, unknown>,
      ctx: FieldRecommendationResolveContext,
    ) => FieldLayoutRecommendation | null
  }
  choiceRecommendationResolve?: FieldDynamicChoiceRecommendation
}

export function useChoiceFieldRecommendation(
  config: ChoiceFieldRecommendationHost,
  args: {
    options: readonly FieldOption[]
    selectOptionList?: readonly SelectFieldOptionListItem[]
    value: string | string[] | undefined
    disabled?: boolean
    namePrefix?: string
  },
): {
  recommendation: FieldLayoutRecommendation | null
  options: FieldOption[]
  selectOptions?: SelectFieldOptionListItem[]
} {
  const { setValue, getValues } = useFormContext()
  const dependsOn = [
    ...(config.recommendationResolve?.dependsOn ?? []),
    ...(config.choiceRecommendationResolve?.dependsOn ?? []),
  ]
  const watched = useDependsOnValues(dependsOn, args.namePrefix)

  return React.useMemo(() => {
    const resolveName = (name: string) => (args.namePrefix ? `${args.namePrefix}.${name}` : name)
    const ctx: FieldRecommendationResolveContext = {
      setValue: (name, value, options) => setValue(resolveName(name), value, options),
      getValues: (name) => (name === undefined ? getValues() : getValues(resolveName(name))),
    }

    if (config.recommendationResolve) {
      const layout = config.recommendationResolve.recommendationWhen(
        getValues() as Record<string, unknown>,
        ctx,
      )
      return {
        recommendation: layout,
        options: [...args.options],
        selectOptions: args.selectOptionList ? [...args.selectOptionList] : undefined,
      }
    }

    const dynamicChoice = resolveDynamicChoiceRecommendation(
      config.choiceRecommendationResolve,
      getValues() as Record<string, unknown>,
      ctx,
    )

    const resolved = resolveChoiceFieldRecommendation({
      config,
      fieldType: config.type,
      options: args.options,
      selectOptionList: args.selectOptionList,
      value: args.value,
      disabled: args.disabled,
      choice:
        ('choiceRecommendation' in config ? config.choiceRecommendation : undefined) ??
        dynamicChoice.choice,
      actionBuilder: dynamicChoice.actionBuilder,
      ctx,
    })

    return {
      recommendation: resolved.layout,
      options: resolved.options,
      selectOptions: resolved.selectOptions,
    }
  }, [
    args.disabled,
    args.namePrefix,
    args.options,
    args.value,
    config,
    getValues,
    setValue,
    watched,
  ])
}
