import { describe, expect, it } from 'vitest'

import {
  fieldAnatomyHeaderBodyGapClasses,
  fieldSettingsRowClasses,
} from '../../anatomy/field.variants'
import {
  mapFormLabelPositionToLayout,
  resolveFieldActionBandClassName,
  resolveFieldLabelAlignClassName,
  resolveFieldPresentation,
  resolveFieldRowClasses,
} from '../field-row-presentation.lib'
import type { FieldControlBand } from '../../anatomy/field-control-band.variants'
import type { FieldLabelLayout } from '../field-row-presentation.lib'
import type { FieldSizeToken } from '../../anatomy/field-sizing.variants'

const LABEL_LAYOUTS: FieldLabelLayout[] = ['hidden', 'stacked', 'inline', 'settings']
const CONTROL_BANDS: FieldControlBand[] = ['single-line', 'content-sized']
const SIZES: FieldSizeToken[] = ['xs', 'sm', 'md', 'lg']

const SIZE_MODIFIERS: Record<FieldSizeToken, string> = {
  xs: 'ui-field-control-band--xs',
  sm: 'ui-field-control-band--sm',
  md: 'ui-field-control-band--md',
  lg: 'ui-field-control-band--lg',
}

const LEGACY_MIN_HEIGHT_UTILITIES: Record<FieldSizeToken, string> = {
  xs: 'min-h-6',
  sm: 'min-h-8',
  md: 'min-h-9',
  lg: 'min-h-11',
}

describe('resolveFieldPresentation', () => {
  it.each(
    LABEL_LAYOUTS.flatMap((labelLayout) =>
      CONTROL_BANDS.flatMap((controlBand) =>
        SIZES.map((size) => ({ size, labelLayout, controlBand })),
      ),
    ),
  )('resolves $labelLayout × $controlBand × $size', ({ size, labelLayout, controlBand }) => {
    const presentation = resolveFieldPresentation({ size, labelLayout, controlBand })

    expect(presentation.controlSize).toBe(size)
    expect(presentation.controlBandClassName).toContain('ui-field-control-band')
    expect(presentation.controlBandClassName).toContain(SIZE_MODIFIERS[size])
    expect(presentation.labelClassName).toBeTruthy()
    expect(presentation.controlBandClassName).not.toContain('flex')
    expect(presentation.controlBandClassName).not.toContain('w-full')
    expect(presentation.controlBandClassName).not.toContain('min-w-0')

    if (controlBand === 'single-line') {
      expect(presentation.controlBandClassName).toContain('ui-field-control-band--single-line')
      expect(presentation.controlBandClassName).not.toContain(
        'ui-field-control-band--content-sized',
      )
      expect(presentation.controlBandClassName).not.toContain('min-h-0')
      expect(presentation.controlBandClassName).not.toContain('h-auto')
      expect(presentation.controlBandClassName).not.toContain('items-start')
      expect(presentation.controlBandClassName).not.toContain('items-center')
      for (const other of SIZES) {
        if (other === size) continue
        expect(presentation.controlBandClassName).not.toContain(SIZE_MODIFIERS[other])
      }
      for (const token of Object.values(LEGACY_MIN_HEIGHT_UTILITIES)) {
        expect(presentation.controlBandClassName).not.toContain(token)
      }
    } else {
      expect(presentation.controlBandClassName).toContain('ui-field-control-band--content-sized')
      expect(presentation.controlBandClassName).not.toContain('ui-field-control-band--single-line')
      expect(presentation.controlBandClassName).not.toContain('min-h-0')
      expect(presentation.controlBandClassName).not.toContain('h-auto')
      expect(presentation.controlBandClassName).not.toContain('items-start')
      expect(presentation.controlBandClassName).not.toContain('items-center')
      for (const token of Object.values(LEGACY_MIN_HEIGHT_UTILITIES)) {
        expect(presentation.controlBandClassName).not.toContain(token)
      }
    }

    if (labelLayout === 'stacked') {
      expect(presentation.groupClassName).toContain('flex-col')
      expect(resolveFieldLabelAlignClassName(labelLayout, size)).toContain(
        fieldAnatomyHeaderBodyGapClasses[size].stack,
      )
    }
    if (labelLayout === 'inline') {
      expect(presentation.groupClassName).toContain('items-center')
    }
    if (labelLayout === 'settings') {
      expect(presentation.groupClassName).toBe(fieldSettingsRowClasses)
    }
    if (labelLayout === 'hidden') {
      expect(presentation.groupClassName).toBe('')
    }
  })
})

describe('resolveFieldRowClasses', () => {
  it('defaults to control-edge form row (items-end, gap-6)', () => {
    const classes = resolveFieldRowClasses()
    expect(classes).toContain('flex')
    expect(classes).toContain('flex-wrap')
    expect(classes).toContain('items-end')
    expect(classes).toContain('gap-6')
  })

  it('maps toolbar gap and center alignment', () => {
    const classes = resolveFieldRowClasses({
      layout: 'flow',
      align: 'center',
      gap: 'toolbar',
    })
    expect(classes).toContain('items-center')
    expect(classes).toContain('gap-2')
  })

  it('maps compact gap for tighter form rows', () => {
    const classes = resolveFieldRowClasses({ gap: 'compact' })
    expect(classes).toContain('gap-4')
    expect(classes).not.toContain('gap-6')
  })

  it('maps start alignment for rows with reserved derived metadata', () => {
    const classes = resolveFieldRowClasses({ align: 'start' })
    expect(classes).toContain('items-start')
  })
})

describe('mapFormLabelPositionToLayout', () => {
  it('maps above/settings/inline', () => {
    expect(mapFormLabelPositionToLayout('above')).toBe('stacked')
    expect(mapFormLabelPositionToLayout(undefined)).toBe('stacked')
    expect(mapFormLabelPositionToLayout('settings')).toBe('settings')
    expect(mapFormLabelPositionToLayout('inline')).toBe('inline')
  })
})

describe('resolveFieldActionBandClassName', () => {
  it('returns a single-line band at the given size', () => {
    const sm = resolveFieldActionBandClassName('sm')
    expect(sm).toContain('ui-field-control-band')
    expect(sm).toContain('ui-field-control-band--single-line')
    expect(sm).toContain('ui-field-control-band--sm')
    expect(sm).not.toContain('min-h-8')

    const md = resolveFieldActionBandClassName('md')
    expect(md).toContain('ui-field-control-band--md')
    expect(md).not.toContain('min-h-9')
  })
})
