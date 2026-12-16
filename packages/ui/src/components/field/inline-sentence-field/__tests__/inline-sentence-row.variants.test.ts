import { describe, expect, it } from 'vitest'

import {
  diceFormulaSeparatorVariants,
  inlineSentenceConnectorVariants,
} from '../inline-sentence-row.variants'

describe('inlineSentenceConnectorVariants', () => {
  it('applies sentence connector typography for prose tone', () => {
    expect(inlineSentenceConnectorVariants({ size: 'sm', tone: 'prose' })).toContain(
      'text-style-field-sentence-connector-sm',
    )
    expect(inlineSentenceConnectorVariants({ size: 'md', tone: 'prose' })).toContain(
      'text-style-field-sentence-connector-md',
    )
    expect(inlineSentenceConnectorVariants({ size: 'lg', tone: 'prose' })).toContain(
      'text-style-field-sentence-connector-lg',
    )
  })

  it('matches label tone to prose connector typography', () => {
    expect(inlineSentenceConnectorVariants({ size: 'md', tone: 'label' })).toContain(
      'text-style-field-sentence-connector-md',
    )
    expect(inlineSentenceConnectorVariants({ size: 'md', tone: 'label' })).not.toContain(
      'font-field-label',
    )
  })

  it('applies mono tone chrome for dice separators', () => {
    expect(diceFormulaSeparatorVariants({ size: 'sm' })).toContain('text-xs')
    expect(diceFormulaSeparatorVariants({ size: 'sm' })).toContain('font-mono')
    expect(diceFormulaSeparatorVariants({ size: 'sm' })).toContain('px-2')
  })
})
