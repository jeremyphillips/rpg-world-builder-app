import type { FacingResolution, MonsterActionAttackProfile } from '@rpg/contracts'

import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import type { MonsterActionSection } from '../../../monsters/lib/actions/references/monster-action-equipment-references'
import { resolveActionStatBlockRulesFacingForForm } from '../../../monsters/lib/presentation/resolve-action-stat-block-rules-facing-for-form'
import type { MonsterFormValues } from '../../../monsters/lib/form/monster-form-values'

export type MonsterActionFacingDraftResult = {
  resolution: FacingResolution
  attackProfile?: MonsterActionAttackProfile
}

export function resolveMonsterActionDraftFacing(input: {
  values: MonsterFormValues
  ctx: ContentFormCtx
  actionId: string
  section: MonsterActionSection
}): MonsterActionFacingDraftResult {
  const outcome = resolveActionStatBlockRulesFacingForForm(input)

  if (outcome.status === 'unavailable') return { resolution: outcome }
  if (outcome.status !== 'ready') {
    return { resolution: { status: outcome.status, reason: outcome.reason } }
  }

  return {
    resolution: {
      status: 'ready',
      document: outcome.facing.document,
    },
    attackProfile: outcome.attackProfile,
  }
}
