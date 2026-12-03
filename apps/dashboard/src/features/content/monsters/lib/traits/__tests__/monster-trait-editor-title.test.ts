import type { MonsterBodyDraft } from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import { TRAIT_MASTER_DETAIL_ITEM_NOUN } from '../../../../species/lib/species-trait-form-labels'
import { resolveMasterDetailRowTitle } from '../../../../lib/master-detail/metadata/master-detail-row-title'
import { monsterTraitPreviewBaseName } from '../monster-trait-editor-title'
import { resolveMonsterTraitRowTitleConfig } from '../monster-trait-row-title'

describe('monster trait editor titles', () => {
  it('projects unnamed custom traits via the display projector', () => {
    const rows: MonsterBodyDraft['traits'] = [
      { id: 'dark', definitionId: 'flyby' },
      { id: 'first', kind: 'custom', name: '' },
      { id: 'named', kind: 'custom', name: 'Trait 1' },
      { id: 'second', kind: 'custom', name: '   ' },
    ]

    const config = resolveMonsterTraitRowTitleConfig('Owl')
    expect(
      resolveMasterDetailRowTitle(config, {
        row: rows[1]!,
        rows,
        index: 1,
        fieldId: 'first',
        lastAddedFieldId: null,
        itemNoun: TRAIT_MASTER_DETAIL_ITEM_NOUN,
        rowReady: true,
      }).displayTitle,
    ).toBe('Unnamed Trait')
    expect(
      resolveMasterDetailRowTitle(config, {
        row: rows[2]!,
        rows,
        index: 2,
        fieldId: 'named',
        lastAddedFieldId: null,
        itemNoun: TRAIT_MASTER_DETAIL_ITEM_NOUN,
        rowReady: true,
      }).displayTitle,
    ).toBe('Trait 1')
    expect(
      resolveMasterDetailRowTitle(config, {
        row: rows[3]!,
        rows,
        index: 3,
        fieldId: 'second',
        lastAddedFieldId: null,
        itemNoun: TRAIT_MASTER_DETAIL_ITEM_NOUN,
        rowReady: true,
      }).displayTitle,
    ).toBe('Unnamed Trait')
  })

  it('uses the preset display name for a preview and Unnamed Trait for an empty custom trait', () => {
    const preset = { id: 'pack', definitionId: 'pack-tactics' }
    const custom = { id: 'note', kind: 'custom', name: '' }
    const rows = [preset, custom]
    expect(monsterTraitPreviewBaseName(preset, 'Owl', rows)).toBe('Pack Tactics')
    expect(monsterTraitPreviewBaseName(custom, 'Owl', rows)).toBe('Unnamed Trait')
  })

  it('keeps template titles readonly and does not attach acquisition initial edit to row titles', () => {
    const config = resolveMonsterTraitRowTitleConfig('Owl')

    const custom = resolveMasterDetailRowTitle(config, {
      row: { id: 'new', kind: 'custom', name: '' },
      rows: [{ id: 'new', kind: 'custom', name: '' }],
      index: 0,
      fieldId: 'field-1',
      lastAddedFieldId: 'field-1',
      itemNoun: TRAIT_MASTER_DETAIL_ITEM_NOUN,
      rowReady: true,
    })
    expect(custom.displayTitle).toBe('Unnamed Trait')
    expect(custom.inlineTitle).toMatchObject({
      field: 'name',
      mode: 'authored',
      fallback: 'Unnamed Trait',
      placeholder: 'Unnamed Trait',
    })
    expect(custom.inlineTitle?.initialEdit).toBeFalsy()

    const template = resolveMasterDetailRowTitle(config, {
      row: { id: 'pack', kind: 'template', templateId: 'pack-tactics' },
      rows: [{ id: 'pack', kind: 'template', templateId: 'pack-tactics' }],
      index: 0,
      fieldId: 'field-2',
      lastAddedFieldId: 'field-2',
      itemNoun: TRAIT_MASTER_DETAIL_ITEM_NOUN,
      rowReady: true,
    })
    expect(template.inlineTitle).toMatchObject({
      field: 'nameOverride',
      mode: 'override',
    })
    expect(template.displayTitle).toBe('Pack Tactics')
  })
})
