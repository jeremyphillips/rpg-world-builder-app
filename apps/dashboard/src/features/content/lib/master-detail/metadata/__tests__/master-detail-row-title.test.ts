import { describe, expect, it } from 'vitest'

import { resolveMonsterTraitRowTitleConfig } from '../../../../monsters/lib/traits/monster-trait-row-title'

import { defineMasterDetailItemNoun } from '../../master-detail-item-noun'
import { resolveMasterDetailRowTitle } from '../master-detail-row-title'

const ctx = {
  index: 0,
  fieldId: 'trait-0',
  rows: [] as never[],
  itemNoun: defineMasterDetailItemNoun({
    label: 'Trait',
    singular: 'Trait',
    plural: 'Traits',
  }),
  lastAddedFieldId: null,
  rowReady: true,
} as const

describe('resolveMasterDetailRowTitle', () => {
  it('resolves legendary resistance list title without day notation', () => {
    const resolution = resolveMasterDetailRowTitle(resolveMonsterTraitRowTitleConfig('Lich'), {
      ...ctx,
      row: {
        id: 'lr',
        kind: 'template',
        templateId: 'legendary-resistance',
        config: { uses: { normal: 3 } },
      },
    })
    expect(resolution.displayTitle).toBe('Legendary Resistance')
  })

  it('binds monster preset traits to nameOverride', () => {
    const resolution = resolveMasterDetailRowTitle(resolveMonsterTraitRowTitleConfig('Owl'), {
      ...ctx,
      row: { id: 'fly', definitionId: 'flyby' },
    })
    expect(resolution.displayTitle).toBe('Flyby')
    expect(resolution.inlineTitle?.field).toBe('nameOverride')
  })
})
