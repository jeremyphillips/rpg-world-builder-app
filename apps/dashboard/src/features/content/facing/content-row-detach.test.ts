import { describe, expect, it } from 'vitest'

import { resolveMasterDetailRowTitle } from '../lib/master-detail/metadata/master-detail-row-title'
import { MONSTER_ACTION_ITEM_NOUN } from '../monsters/lib/master-detail/monster-master-detail-labels'
import { createMonsterActionRowTitleConfig } from '../monsters/lib/actions/list/monster-action-row-title'
import type { MonsterFormValues } from '../monsters/lib/form/monster-form-values'
import type { MonsterActionDraftRow } from '../monsters/lib/actions/draft/monster-action-presets'

describe('pilot family detach control', () => {
  it('exposes detach on a bite row with an override and hides it after preset detach', () => {
    const bite = {
      id: 'bite',
      kind: 'natural-weapon',
      familyId: 'natural-attack',
      recognizedPresetId: 'bite',
    } as MonsterActionDraftRow
    const config = createMonsterActionRowTitleConfig({
      section: 'actions',
      values: { actions: [bite] } as MonsterFormValues,
      ctx: { equipmentCatalogStatus: 'ready' } as never,
    })
    const resolved = resolveMasterDetailRowTitle(config, {
      row: bite,
      rows: [bite],
      index: 0,
      fieldId: 'bite',
      lastAddedFieldId: null,
      itemNoun: MONSTER_ACTION_ITEM_NOUN,
      rowReady: true,
    })
    expect(resolved.inlineTitle?.detachLabel).toBe('Use family name')

    const detached = { ...bite }
    delete (detached as { recognizedPresetId?: string }).recognizedPresetId
    const detachedTitle = resolveMasterDetailRowTitle(config, {
      row: detached,
      rows: [detached],
      index: 0,
      fieldId: 'bite',
      lastAddedFieldId: null,
      itemNoun: MONSTER_ACTION_ITEM_NOUN,
      rowReady: true,
    })
    expect(detachedTitle.displayTitle).toBe('Natural Attack')
    expect(detachedTitle.inlineTitle?.detachLabel).toBeUndefined()
  })
})
