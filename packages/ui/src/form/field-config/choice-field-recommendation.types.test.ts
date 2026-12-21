import { describe, expectTypeOf, it } from 'vitest'

import type { FieldLayoutRecommendation } from '../../components/field/anatomy/field-recommendation.types'
import type { FieldChoiceRecommendation } from '../recommendations/choice-recommendation.types'
import type { FieldDynamicChoiceRecommendation } from '../recommendations/field-dynamic-choice-recommendation.types'
import type { FieldDynamicRecommendation } from './field-dynamic.types'
import type { ChoiceFieldRecommendationConfig } from './choice-field-recommendation.types'
import type {
  ChipsFieldConfig,
  ComboboxFieldConfig,
  SelectFieldConfig,
} from './choice-fields.types'

const sampleChoice: FieldChoiceRecommendation = {
  kind: 'choice',
  source: { kind: 'for', label: 'Humanoid' },
  values: ['small', 'medium'],
}

const sampleSummary: FieldLayoutRecommendation = {
  kind: 'summary',
  text: 'Recommended for Humanoid — Small or Medium',
}

const sampleDynamicLayout: FieldDynamicRecommendation = {
  dependsOn: ['creatureType'],
  recommendationWhen: () => sampleSummary,
}

const sampleDynamicChoice: FieldDynamicChoiceRecommendation = {
  dependsOn: ['creatureType'],
  choiceRecommendationWhen: () => sampleChoice,
}

describe('choice field recommendation config', () => {
  it('accepts one static layout recommendation', () => {
    expectTypeOf<{
      recommendation: FieldLayoutRecommendation
    }>().toMatchTypeOf<ChoiceFieldRecommendationConfig>()
  })

  it('accepts one dynamic layout recommendation', () => {
    expectTypeOf<{
      recommendationResolve: FieldDynamicRecommendation
    }>().toMatchTypeOf<ChoiceFieldRecommendationConfig>()
  })

  it('accepts one static choice payload', () => {
    expectTypeOf<{
      choiceRecommendation: FieldChoiceRecommendation
    }>().toMatchTypeOf<ChoiceFieldRecommendationConfig>()
  })

  it('accepts one dynamic choice payload', () => {
    expectTypeOf<{
      choiceRecommendationResolve: FieldDynamicChoiceRecommendation
    }>().toMatchTypeOf<ChoiceFieldRecommendationConfig>()
  })

  it('rejects static layout plus dynamic layout resolve', () => {
    type StaticAndDynamic = {
      recommendation: FieldLayoutRecommendation
      recommendationResolve: FieldDynamicRecommendation
    }
    expectTypeOf<StaticAndDynamic>().not.toMatchTypeOf<ChoiceFieldRecommendationConfig>()
  })

  it('rejects choice payload plus custom layout markup', () => {
    type ChoiceAndLayout = {
      choiceRecommendation: FieldChoiceRecommendation
      recommendation: FieldLayoutRecommendation
    }
    expectTypeOf<ChoiceAndLayout>().not.toMatchTypeOf<ChoiceFieldRecommendationConfig>()
  })

  it('rejects simultaneous static and dynamic choice sources', () => {
    type DualChoiceSource = {
      choiceRecommendation: FieldChoiceRecommendation
      choiceRecommendationResolve: FieldDynamicChoiceRecommendation
    }
    expectTypeOf<DualChoiceSource>().not.toMatchTypeOf<ChoiceFieldRecommendationConfig>()
  })
})

describe('choice field recommendation config on field types', () => {
  it('documents combobox-only action builders', () => {
    const comboboxOnlyBuilder: ComboboxFieldConfig['choiceRecommendationActionBuilder'] = () => null
    void comboboxOnlyBuilder
  })

  it('rejects layout and dynamic layout together on select fields', () => {
    const base = {
      type: 'select' as const,
      name: 'alignment',
      label: 'Alignment',
      options: [],
    }

    const valid: SelectFieldConfig = {
      ...base,
      choiceRecommendation: sampleChoice,
    }
    expectTypeOf(valid).toMatchTypeOf<SelectFieldConfig>()

    // @ts-expect-error static and dynamic layout inputs are mutually exclusive
    const invalid: SelectFieldConfig = {
      ...base,
      recommendation: sampleSummary,
      recommendationResolve: sampleDynamicLayout,
    }
    void invalid
  })

  it('rejects choice payload with custom layout markup on chips fields', () => {
    const base = {
      type: 'chips' as const,
      name: 'sizes',
      label: 'Sizes',
      options: [],
    }

    // @ts-expect-error choice and layout recommendation cannot be combined
    const invalid: ChipsFieldConfig = {
      ...base,
      choiceRecommendation: sampleChoice,
      recommendation: sampleSummary,
    }
    void invalid
  })

  it('rejects dual choice sources on combobox fields', () => {
    const base = {
      type: 'combobox' as const,
      name: 'languages',
      label: 'Languages',
      options: [],
    }

    // @ts-expect-error static and dynamic choice sources are mutually exclusive
    const invalid: ComboboxFieldConfig = {
      ...base,
      choiceRecommendation: sampleChoice,
      choiceRecommendationResolve: sampleDynamicChoice,
    }
    void invalid
  })

  it('rejects action builders on chip summaries', () => {
    const base = {
      type: 'chips' as const,
      name: 'sizes',
      label: 'Sizes',
      options: [],
      choiceRecommendation: sampleChoice,
    }

    expectTypeOf(base).toMatchTypeOf<ChipsFieldConfig>()

    // @ts-expect-error add-combobox action builders are combobox-only
    const invalid: ChipsFieldConfig = {
      ...base,
      choiceRecommendationActionBuilder: () => null,
    }
    void invalid
  })
})
