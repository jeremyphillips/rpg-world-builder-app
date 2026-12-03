import { resolveMasterDetailRowTitle } from '../../../../lib/master-detail/metadata/master-detail-row-title'
import { MONSTER_ACTION_ITEM_NOUN } from '../../monster-form-labels'
import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'
import type { MonsterFormValues } from '../../monster-form-values'
import { createMonsterActionRowTitleConfig } from './monster-action-row-title'
import type { MonsterActionDraftRow } from '../draft/monster-action-presets'
import type { MonsterActionSection } from '../references/monster-action-equipment-references'

/** Display titles for one action section via shared row projection. */
export function monsterActionRowDisplayTitles(
  rows: readonly MonsterActionDraftRow[],
  values: MonsterFormValues | undefined,
  ctx: ContentFormCtx,
  section?: MonsterActionSection,
): Map<string, string> {
  const config = createMonsterActionRowTitleConfig({
    section: section ?? 'actions',
    values,
    ctx,
  })
  const titles = new Map<string, string>()
  rows.forEach((row, index) => {
    if (!row?.id || typeof row.kind !== 'string') return
    const resolution = resolveMasterDetailRowTitle(config, {
      row,
      rows,
      index,
      fieldId: row.id,
      lastAddedFieldId: null,
      itemNoun: MONSTER_ACTION_ITEM_NOUN,
      rowReady: true,
    })
    titles.set(row.id, resolution.displayTitle)
  })
  return titles
}
