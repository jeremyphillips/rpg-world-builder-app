import type { FormItem } from '@rpg/ui/form'

import {
  buildActiveCreatureTypeFieldOptions,
  buildSeedCreatureTypeVocabulary,
} from '@/features/vocabulary'

import { buildRulesFieldsForSurface } from './character-configuration-form-fields'

/** Create-wizard rule fields (call after character-configuration form modules are initialized). */
export function buildCreateRulesFields(): FormItem[] {
  return buildRulesFieldsForSurface(
    'create',
    buildActiveCreatureTypeFieldOptions(buildSeedCreatureTypeVocabulary()),
  )
}
