import type { FieldLayoutRecommendation } from '../../components/field/anatomy/field-recommendation.types'
import type { FieldOption, SelectFieldOptionListItem } from '../field-config/field-options'
import type { ComboboxFieldConfig } from '../field-config/choice-fields.types'
import type { ChoiceFieldRecommendationConfig } from '../field-config/choice-field-recommendation.types'
import type { FieldRecommendationResolveContext } from '../field-config/field-dynamic.types'
import type { FieldChoiceRecommendation } from './choice-recommendation.types'
import {
  type ChoiceRecommendationActionBuilder,
  type ChoiceRecommendationControlKind,
  type ChoiceRecommendationProjection,
  decorateFieldOptionsWithComboboxAnnotations,
  decorateOptionsWithChoiceProjection,
  decorateSelectFieldOptionList,
  projectChoiceRecommendation,
} from './project-choice-recommendation.lib'

export type ResolvedChoiceFieldRecommendation = {
  layout: FieldLayoutRecommendation | null
  projection: ChoiceRecommendationProjection | null
  options: FieldOption[]
  selectOptions?: SelectFieldOptionListItem[]
}

export function resolveChoiceRecommendationControlKind(args: {
  fieldType: 'select' | 'chips' | 'combobox'
  closedPlaceholderIntent?: 'choice' | 'add'
}): ChoiceRecommendationControlKind {
  if (args.fieldType === 'combobox') {
    return args.closedPlaceholderIntent === 'add' ? 'combobox-add' : 'combobox-annotate'
  }
  return args.fieldType
}

export function resolveChoiceFieldRecommendation(args: {
  config: ChoiceFieldRecommendationConfig & {
    closedPlaceholderIntent?: 'choice' | 'add'
    type?: 'select' | 'chips' | 'combobox'
  }
  fieldType: 'select' | 'chips' | 'combobox'
  options: readonly FieldOption[]
  selectOptionList?: readonly SelectFieldOptionListItem[]
  value: string | string[] | undefined
  disabled?: boolean
  choice?: FieldChoiceRecommendation | null
  actionBuilder?: ChoiceRecommendationActionBuilder
  ctx?: FieldRecommendationResolveContext
}): ResolvedChoiceFieldRecommendation {
  if (args.config.recommendation) {
    return {
      layout: args.config.recommendation,
      projection: null,
      options: [...args.options],
    }
  }

  if (args.choice) {
    const controlKind = resolveChoiceRecommendationControlKind({
      fieldType: args.fieldType,
      closedPlaceholderIntent: args.config.closedPlaceholderIntent,
    })
    const actionBuilder =
      args.actionBuilder ??
      (args.fieldType === 'combobox'
        ? (args.config as ComboboxFieldConfig).choiceRecommendationActionBuilder
        : undefined)

    const projectionWithLayout = projectChoiceRecommendation({
      input: args.choice,
      controlKind,
      options: args.options,
      value: args.value,
      disabled: args.disabled,
      actionBuilder,
      ctx: args.ctx,
    })

    const options =
      controlKind === 'combobox-add' || controlKind === 'combobox-annotate'
        ? decorateFieldOptionsWithComboboxAnnotations(args.options, projectionWithLayout)
        : decorateOptionsWithChoiceProjection(args.options, projectionWithLayout)

    const selectOptions =
      args.fieldType === 'select'
        ? decorateSelectFieldOptionList(
            args.selectOptionList ?? (args.options as SelectFieldOptionListItem[]),
            projectionWithLayout,
          )
        : undefined

    return {
      layout: projectionWithLayout.layout,
      projection: projectionWithLayout,
      options,
      selectOptions,
    }
  }

  return {
    layout: null,
    projection: null,
    options: [...args.options],
  }
}
