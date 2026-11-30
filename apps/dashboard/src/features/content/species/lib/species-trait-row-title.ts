import type { MasterDetailRowTitleConfig } from '../../lib/master-detail/master-detail-row-title'

export const speciesTraitRowTitleConfig: MasterDetailRowTitleConfig = {
  contentKey: 'species-traits',
  env: {},
}

export function createSpeciesTraitRowTitleConfig(): MasterDetailRowTitleConfig {
  return speciesTraitRowTitleConfig
}

export const HERITAGE_OPTION_ROW_TITLE: MasterDetailRowTitleConfig = {
  contentKey: 'species-heritage-options',
  env: {},
}
