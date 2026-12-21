import { describe, expect, it } from 'vitest'

import { resolveMasterDetailRowTitle } from '../../lib/master-detail/metadata/master-detail-row-title'
import { CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN } from './class-feature-form-labels'
import { createClassFeatureRowTitleConfig } from './class-feature-row-title'

describe('createClassFeatureRowTitleConfig', () => {
  const config = createClassFeatureRowTitleConfig('Fighter')

  it('uses authored titles for custom features', () => {
    const resolution = resolveMasterDetailRowTitle(config, {
      row: {
        kind: 'custom',
        name: 'Second Wind',
        level: 1,
        grantGroups: [],
        available: true,
        tables: [],
      },
      index: 0,
      fieldId: 'f0',
      rows: [],
      itemNoun: CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN,
      lastAddedFieldId: null,
      rowReady: true,
    })
    expect(resolution.inlineTitle).toMatchObject({ mode: 'authored', field: 'name' })
    expect(resolution.displayTitle).toBe('Second Wind')
  })

  it('projects empty custom features to Unnamed Feature', () => {
    const resolution = resolveMasterDetailRowTitle(config, {
      row: {
        kind: 'custom',
        name: '',
        level: 1,
        grantGroups: [],
        available: true,
        tables: [],
      },
      index: 0,
      fieldId: 'f0',
      rows: [],
      itemNoun: CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN,
      lastAddedFieldId: null,
      rowReady: true,
    })
    expect(resolution.displayTitle).toBe('Unnamed Feature')
  })

  it('shows the generated subclass milestone title without inline editing', () => {
    const resolution = resolveMasterDetailRowTitle(config, {
      row: {
        kind: 'subclass-choice',
        name: '',
        level: 3,
        grantGroups: [],
        available: true,
        tables: [],
      },
      index: 0,
      fieldId: 'f0',
      rows: [],
      itemNoun: CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN,
      lastAddedFieldId: null,
      rowReady: true,
    })
    expect(resolution.inlineTitle).toBeUndefined()
    expect(resolution.displayTitle).toBe('Subclass Choice')
  })
})
