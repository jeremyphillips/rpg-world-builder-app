import { monsterActionKindSchema, type MonsterActionKind } from '@rpg/contracts'

import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'
import type { MasterDetailRowTitleConfig } from '../../../../lib/master-detail/metadata/master-detail-row-title'
import type { MonsterActionCaptionFacts } from '../../../../lib/master-detail/metadata/master-detail-caption-facts'
import type { MonsterFormValues } from '../../form/monster-form-values'
import type { MonsterActionSection } from '../references/monster-action-equipment-references'
import type { MonsterActionDraftRow } from '../draft/monster-action-presets'

export function resolveMonsterActionCaptionFacts(
  row: unknown,
): MonsterActionCaptionFacts | undefined {
  const action = row as MonsterActionDraftRow | undefined
  if (!action?.kind) return undefined
  const kindParse = monsterActionKindSchema.safeParse(action.kind)
  if (!kindParse.success) return undefined
  return { kind: kindParse.data as MonsterActionKind }
}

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
