import { describe, expect, it } from 'vitest'

import type { FieldWidth } from '../field-control.variants'
import { resolveFieldRowColumnTracks } from '../../groups/field-row-column-tracks.lib'
import { resolveFieldRowAnatomyPresentation } from '../field-row-anatomy.variants'

describe('resolveFieldRowAnatomyPresentation', () => {
  it('emits anatomy-grid classes and column custom properties from width tokens', () => {
    const widths: FieldWidth[] = ['full', '1/3']
    const { gridTemplateColumns } = resolveFieldRowColumnTracks(widths)
    const presentation = resolveFieldRowAnatomyPresentation(widths, 'form')

    expect(presentation.className).toContain('ui-field-row')
    expect(presentation.className).toContain('ui-field-row--gap-form')
    expect(presentation.className).not.toContain('gap-x-6')
    expect(presentation.style).toMatchObject({
      '--field-row-cols': gridTemplateColumns,
    })
    expect(presentation.collapseMinWidth).toBeGreaterThan(0)
  })

  it('uses compact horizontal gap when requested', () => {
    const presentation = resolveFieldRowAnatomyPresentation(['1/2', '1/2'], 'compact')

    expect(presentation.className).toContain('ui-field-row--gap-compact')
    expect(presentation.className).not.toContain('ui-field-row--gap-form')
  })

  it('interleaves divider tracks and suppresses gap-x when fieldDivider is enabled', () => {
    const presentation = resolveFieldRowAnatomyPresentation(['1/2', '1/2'], 'form', {
      fieldDivider: true,
      rhythm: 'comfortable',
    })

    expect(presentation.className).toContain('ui-field-row--gap-none')
    expect(presentation.className).not.toContain('ui-field-row--gap-form')
    expect(
      String(presentation.style['--field-row-cols' as keyof typeof presentation.style]),
    ).toContain(' auto ')
  })
})
