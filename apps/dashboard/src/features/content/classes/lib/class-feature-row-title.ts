import type { MasterDetailRowTitleConfig } from '../../lib/master-detail/master-detail-row-title'

export function classFeatureRowTitleConfig(className?: string): MasterDetailRowTitleConfig {
  return {
    contentKey: 'class-features',
    env: { className },
  }
}

export function createClassFeatureRowTitleConfig(className?: string): MasterDetailRowTitleConfig {
  return classFeatureRowTitleConfig(className)
}
