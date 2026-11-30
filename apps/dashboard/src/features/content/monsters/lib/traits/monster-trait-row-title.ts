import type { MasterDetailRowTitleConfig } from '../../../lib/master-detail/master-detail-row-title'

export function resolveMonsterTraitRowTitleConfig(monsterName: string): MasterDetailRowTitleConfig {
  return {
    contentKey: 'monster-traits',
    env: { monsterName },
  }
}
