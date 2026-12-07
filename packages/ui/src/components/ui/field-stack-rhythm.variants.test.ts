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
  fieldGroupLegendHeaderMarginVariants,
  resolveFieldGroupBodyGap,
  fieldStackRhythmVariants,
  resolveFieldAnatomyHeaderBodyStackClassName,
  resolveFormInsetPaddingClasses,
  resolveFieldGroupLegendClassName,
} from './field.variants'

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

  it('keeps three-region padding on the same size map via label-region modifiers', () => {
    expect(fieldLabelRegionVariants({ size: 'sm' })).toContain('ui-field-label-region--sm')
    expect(fieldLabelRegionVariants({ size: 'md' })).toContain('ui-field-label-region--md')
    expect(fieldLabelRegionVariants({ size: 'md' })).toContain('ui-field-label-region')
    expect(fieldMessageRegionVariants({ size: 'sm' })).toContain('has-[*]:pt-1.5')
    expect(fieldMessageRegionVariants({ size: 'md' })).toContain('has-[*]:pt-1.5')
  })

  it('derives stack, align, and label-region classes from fieldAnatomyHeaderBodyGapClasses', () => {
    for (const size of ['xs', 'sm', 'md', 'lg'] as const) {
      const { stack, labelRegionBottom } = fieldAnatomyHeaderBodyGapClasses[size]
      expect(fieldAnatomyStackVariants({ size })).toContain(stack)
      expect(fieldAnatomyAlignVariants({ size })).toContain(stack)
      expect(fieldLabelRegionVariants({ size })).toContain(labelRegionBottom)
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
  it('applies legend header margins by size for structural tiers only', () => {
    expect(fieldGroupLegendHeaderMarginVariants({ size: 'section' })).toBe('mb-5')
    expect(fieldGroupLegendHeaderMarginVariants({ size: 'subsection' })).toBe('mb-4')
    expect(fieldGroupLegendHeaderMarginVariants({ size: 'section', rhythm: 'compact' })).toBe(
      'mb-3',
    )
    expect(fieldGroupLegendHeaderMarginVariants({ size: 'subsection', rhythm: 'compact' })).toBe(
      'mb-3',
    )
  })

  it('applies FieldGroup body gap scale for section/subsection only', () => {
    expect(resolveFieldGroupBodyGap({ size: 'section', rhythm: 'comfortable' })).toBe('mt-5')
    expect(resolveFieldGroupBodyGap({ size: 'subsection', rhythm: 'comfortable' })).toBe('mt-4')
    expect(resolveFieldGroupBodyGap({ size: 'section', rhythm: 'compact' })).toBe('mt-3')
  })

  it('composes legend class names with header margin for structural tiers', () => {
    expect(resolveFieldGroupLegendClassName({ size: 'section' })).toContain('mb-5')
    expect(resolveFieldGroupLegendClassName({ size: 'section' })).toContain('ui-field-legend')
    expect(resolveFieldGroupLegendClassName({ size: 'subsection' })).toContain('mb-4')
    expect(resolveFieldGroupLegendClassName({ size: 'subsection' })).toContain(
      'ui-field-legend--subsection',
    )
  })
})

describe('resolveFormInsetPaddingClasses', () => {
  it('returns compact inset padding from shared form inset policy', () => {
    expect(resolveFormInsetPaddingClasses('compact')).toBe('pl-8')
  })
})
