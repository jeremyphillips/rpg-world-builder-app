import { describe, expect, it } from 'vitest'

import {
  fieldAnatomyAlignVariants,
  fieldAnatomyHeaderBodyGapClasses,
  fieldAnatomyStackVariants,
  fieldChipWrapGapClasses,
  fieldLabelHintStackClasses,
  fieldLabelRegionVariants,
  fieldLabelVariants,
  fieldMessageRegionVariants,
  fieldArrayItemListClasses,
  fieldGroupLegendVariants,
  fieldStackRhythmVariants,
  resolveFieldGroupBodyRelationshipClassName,
  resolveFieldAnatomyHeaderBodyStackClassName,
  resolveFormInsetPaddingClasses,
  resolveFieldGroupLegendClassName,
} from '../field.variants'

describe('fieldAnatomyStackVariants', () => {
  it('maps sm to 4px label-to-control gap', () => {
    expect(fieldAnatomyStackVariants({ size: 'sm' })).toContain('ui-field-anatomy--sm')
    expect(fieldAnatomyStackVariants({ size: 'sm' })).toContain('ui-field-anatomy')
  })

  it('maps md and lg to 6px label-to-control gap', () => {
    expect(fieldAnatomyStackVariants({ size: 'md' })).toContain('ui-field-anatomy--md')
    expect(fieldAnatomyStackVariants({ size: 'lg' })).toContain('ui-field-anatomy--lg')
  })

  it('keeps stacked alignment on the same size map as anatomy stack', () => {
    expect(fieldAnatomyAlignVariants({ size: 'sm' })).toContain('ui-field-anatomy--sm')
    expect(fieldAnatomyAlignVariants({ size: 'md' })).toContain('ui-field-anatomy--md')
    expect(fieldAnatomyAlignVariants({ size: 'lg' })).toContain('ui-field-anatomy--lg')
  })

  it('uses 2px between a label cluster and its below-label hint', () => {
    expect(fieldLabelHintStackClasses).toContain('gap-0.5')
  })

  it('keeps three-region shells on the shared BEM classes', () => {
    expect(fieldLabelRegionVariants()).toContain('ui-field__heading')
    expect(fieldMessageRegionVariants()).toContain('ui-field__message')
    expect(fieldMessageRegionVariants()).not.toContain('pt-')
  })

  it('derives stack and align classes from fieldAnatomyHeaderBodyGapClasses', () => {
    for (const size of ['xs', 'sm', 'md', 'lg'] as const) {
      const { stack } = fieldAnatomyHeaderBodyGapClasses[size]
      expect(fieldAnatomyStackVariants({ size })).toContain(stack)
      expect(fieldAnatomyAlignVariants({ size })).toContain(stack)
      expect(resolveFieldAnatomyHeaderBodyStackClassName(size)).toBe(
        fieldAnatomyStackVariants({ size }),
      )
    }
  })

  it('limits chip wrap classes to pill-row gap', () => {
    expect(fieldChipWrapGapClasses).toBe('gap-2')
    expect(fieldChipWrapGapClasses).not.toContain('pt-')
  })

  it('maps label placement without size modifiers on the CVA', () => {
    expect(fieldLabelVariants()).toBe('ui-field-label')
    expect(fieldLabelVariants({ placement: 'inlineSwitch' })).toContain(
      'ui-field-label--placement-inlineSwitch',
    )
    expect(fieldLabelVariants({ copy: true })).toContain('ui-field-label--copy')
  })
})

describe('fieldStackRhythmVariants', () => {
  it('maps comfortable to gap-6', () => {
    expect(fieldStackRhythmVariants({ rhythm: 'comfortable' })).toContain('gap-6')
  })

  it('maps compact to gap-4', () => {
    expect(fieldStackRhythmVariants({ rhythm: 'compact' })).toContain('gap-4')
  })
})

describe('fieldArrayItemListClasses', () => {
  it('uses disclosure gaps for collapsible array items', () => {
    expect(
      fieldArrayItemListClasses({ rhythm: 'comfortable', size: 'md' }, 'separated', 'disclosure'),
    ).toContain('gap-3')
    expect(
      fieldArrayItemListClasses({ rhythm: 'comfortable', size: 'md' }, 'separated', 'disclosure'),
    ).not.toContain('gap-6')
    expect(
      fieldArrayItemListClasses({ rhythm: 'compact', size: 'md' }, 'separated', 'disclosure'),
    ).toContain('gap-2')
  })

  it('uses tighter gaps for compact sm sections', () => {
    expect(fieldArrayItemListClasses({ rhythm: 'comfortable', size: 'sm' })).toContain('gap-3')
    expect(fieldArrayItemListClasses({ rhythm: 'comfortable', size: 'sm' })).not.toContain('gap-6')
  })

  it('uses gap-6 for comfortable md sections', () => {
    expect(fieldArrayItemListClasses({ rhythm: 'comfortable', size: 'md' })).toContain('gap-6')
  })

  it('uses gap-3 for compact sm sections', () => {
    expect(fieldArrayItemListClasses({ rhythm: 'compact', size: 'sm' })).toContain('gap-3')
  })

  it('uses gap-3 for compact md sections', () => {
    expect(fieldArrayItemListClasses({ rhythm: 'compact', size: 'md' })).toContain('gap-3')
  })

  it('uses gap-1 when list gap is conjunction', () => {
    expect(
      fieldArrayItemListClasses({ rhythm: 'comfortable', size: 'md' }, 'separated', 'conjunction'),
    ).toContain('gap-1')
  })
})

describe('field group legend helpers', () => {
  it('applies density-only body relationship classes for structural groups', () => {
    expect(resolveFieldGroupBodyRelationshipClassName('comfortable')).toContain(
      'ui-field-group-body-relationship',
    )
    expect(resolveFieldGroupBodyRelationshipClassName('comfortable')).toContain(
      'ui-form-heading-gap--comfortable',
    )
    expect(resolveFieldGroupBodyRelationshipClassName('compact')).toContain(
      'ui-form-heading-gap--compact',
    )
  })

  it('composes legend typography without legend margin for structural tiers', () => {
    expect(resolveFieldGroupLegendClassName({ size: 'section' })).toContain('ui-field-legend')
    expect(resolveFieldGroupLegendClassName({ size: 'section' })).not.toContain('mb-5')
    expect(resolveFieldGroupLegendClassName({ size: 'subsection' })).toContain(
      'ui-field-legend--subsection',
    )
    expect(resolveFieldGroupLegendClassName({ size: 'subsection' })).not.toContain('mb-4')
    expect(fieldGroupLegendVariants({ size: 'section', rhythm: 'compact' })).toContain(
      'ui-field-legend--section--compact',
    )
  })
})

describe('resolveFormInsetPaddingClasses', () => {
  it('returns compact inset padding from shared form inset policy', () => {
    expect(resolveFormInsetPaddingClasses('compact')).toBe('pl-8')
  })
})
