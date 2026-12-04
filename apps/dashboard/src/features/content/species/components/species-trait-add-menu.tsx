import { SENSE_SET_ID } from '@rpg/contracts'
import type { MasterDetailAcquisitionConfig } from '../../lib/master-detail/master-detail-acquisition-config.types'
import { masterDetailItemFieldNoun } from '../../lib/master-detail/master-detail-constants'
import { TRAIT_MASTER_DETAIL_ITEM_NOUN } from '../lib/species-trait-form-labels'

import { buildLabelDescriptionActiveVocabulary, useVocabularySet } from '@/features/vocabulary'
import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import type { TraitRowForm } from '../lib/species-trait-form-schema'
import { resolveCreatureTraitAcquisitionSelection } from '../../lib/acquisition'
import {
  CREATURE_TRAIT_CUSTOM_ITEM_ID,
  CREATURE_TRAIT_SAVE_ITEM_ID,
} from '../../lib/creature-traits/creature-trait-add-menu'
import {
  SPECIES_TRAIT_ACQUISITION_GROUPS,
  speciesTraitAcquisitionDropdownItems,
  type SpeciesTraitAcquisitionChoice,
} from '../lib/species-trait-acquisition'

export function useSpeciesTraitAcquisition({
  label,
  formCtx,
  traits,
  onAcquire,
}: {
  label: string
  formCtx: ContentFormCtx
  traits: readonly TraitRowForm[]
  onAcquire: (choice: SpeciesTraitAcquisitionChoice) => void
}): MasterDetailAcquisitionConfig {
  const senseSetQuery = useVocabularySet(formCtx.campaignId, SENSE_SET_ID)
  const senseVocabulary = senseSetQuery.data
    ? buildLabelDescriptionActiveVocabulary(senseSetQuery.data)
    : undefined
  const senseVocabularyStatus = senseSetQuery.isPending
    ? 'pending'
    : senseSetQuery.isError
      ? 'error'
      : 'ready'

  const items = formCtx.rulesetId
    ? speciesTraitAcquisitionDropdownItems({
        rulesetId: formCtx.rulesetId,
        traits,
        senseVocabulary,
        senseVocabularyStatus,
      })
    : []

  return {
    label,
    supportingWrap: true,
    searchNoun: masterDetailItemFieldNoun(TRAIT_MASTER_DETAIL_ITEM_NOUN),
    groups: [...SPECIES_TRAIT_ACQUISITION_GROUPS],
    items,
    onSelectItem: (id: string) => {
      if (id === CREATURE_TRAIT_CUSTOM_ITEM_ID) {
        onAcquire({ type: 'custom' })
        return
      }
      if (id === CREATURE_TRAIT_SAVE_ITEM_ID) {
        onAcquire({ type: 'save' })
        return
      }
      if (id.startsWith('template:')) {
        const templateId = id.slice('template:'.length)
        if (templateId) onAcquire({ type: 'template', templateId })
        return
      }
      const selection = resolveCreatureTraitAcquisitionSelection(id)
      if (selection) onAcquire({ type: 'family', selection })
    },
  }
}
