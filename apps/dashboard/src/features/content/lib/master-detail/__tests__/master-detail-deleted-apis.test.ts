import { describe, expect, it } from 'vitest'

import * as embeddedRowMeta from '../embedded/resolve-embedded-row-meta'
import * as itemMeta from '../metadata/master-detail-item-meta'
import * as listDisplay from '../embedded/resolve-embedded-list-display'

const removedSymbols = [
  'joinMasterDetailCaption',
  'resolveListMeta',
  'MasterDetailListMetaInput',
  'classFeatureKindLabel',
  'startingEquipmentOptionCompactSummary',
  'authoredOrdinalName',
  'traitOrdinalLabel',
] as const

describe('removed master-detail APIs', () => {
  it.each(removedSymbols)('does not export %s from master-detail modules', (symbol) => {
    const exported = new Set([
      ...Object.keys(itemMeta),
      ...Object.keys(listDisplay),
      ...Object.keys(embeddedRowMeta),
    ])
    expect(exported.has(symbol), `${symbol} must stay deleted`).toBe(false)
  })
})
