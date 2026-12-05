import { resolveMasterDetailRowTitle } from '../../../../lib/master-detail/metadata/master-detail-row-title'
import { MONSTER_ACTION_ITEM_NOUN } from '../../master-detail/monster-master-detail-labels'
import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'
import type { MonsterFormValues } from '../../form/monster-form-values'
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
  return disambiguateMonsterActionRowTitles(titles)
}

function disambiguateMonsterActionRowTitles(titles: Map<string, string>): Map<string, string> {
  const idsByTitle = new Map<string, string[]>()
  for (const [id, title] of titles) {
    const bucket = idsByTitle.get(title) ?? []
    bucket.push(id)
    idsByTitle.set(title, bucket)
  }
  const result = new Map(titles)
  for (const [title, ids] of idsByTitle) {
    if (ids.length < 2) continue
    ids.forEach((id, index) => {
      if (index === 0) return
      result.set(id, `${title} ${index + 1}`)
    })
  }
  return result
}
