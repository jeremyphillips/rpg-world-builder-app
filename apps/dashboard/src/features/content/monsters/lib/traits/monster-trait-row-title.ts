import type { MasterDetailRowTitleConfig } from '../../../lib/master-detail/metadata/master-detail-row-title'

export { resolveTraitCaptionFacts } from '../../../species/lib/species-trait-row-title'

export function resolveMonsterTraitRowTitleConfig(monsterName: string): MasterDetailRowTitleConfig {
  return {
    contentKey: 'monster-traits',
    env: { monsterName },
  }
}
