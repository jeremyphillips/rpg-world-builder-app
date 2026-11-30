import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import type { MasterDetailRowTitleConfig } from '../../../lib/master-detail/master-detail-row-title'
import type { MonsterFormValues } from '../monster-form-values'
import type { MonsterActionDraftRow } from './monster-action-presets'
import type { MonsterActionSection } from './references/monster-action-equipment-references'

export function createMonsterActionRowTitleConfig(input: {
  section: MonsterActionSection
  values: MonsterFormValues | undefined
  ctx: ContentFormCtx
}): MasterDetailRowTitleConfig {
  return {
    contentKey: 'monster-actions',
    env: {
      values: input.values,
      ctx: input.ctx,
      section: input.section,
    },
  }
}
