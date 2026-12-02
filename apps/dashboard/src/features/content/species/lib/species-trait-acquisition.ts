import type { ButtonDropdownItem } from '@rpg/ui'
import type { AcquisitionSelection } from '@rpg/contracts'

import type { LabelDescriptionActiveVocabulary } from '@/features/vocabulary'
import { toAcquisitionDropdownItems, type AcquisitionMenuOption } from '../../lib/acquisition'
import {
  projectCreatureTraitAcquisition,
  SPECIES_SENSE_MISSING_DESCRIPTION_MESSAGE,
  SPECIES_SENSE_VOCABULARY_READINESS_MESSAGE,
  SPECIES_TRAIT_ACQUISITION_GROUPS,
} from '../../lib/acquisition/project-creature-trait-acquisition'
import type { TraitRowForm } from './species-trait-form-schema'

export {
  SPECIES_SENSE_MISSING_DESCRIPTION_MESSAGE,
  SPECIES_SENSE_VOCABULARY_READINESS_MESSAGE,
  SPECIES_TRAIT_ACQUISITION_GROUPS,
}

export type SpeciesTraitAcquisitionChoice =
  | { type: 'template'; templateId: string }
  | { type: 'family'; selection: AcquisitionSelection }
  | { type: 'custom' }
  | { type: 'save' }

export function speciesTraitAcquisitionOptions(input: {
  rulesetId: string
  traits: readonly TraitRowForm[]
  senseVocabulary?: LabelDescriptionActiveVocabulary
  senseVocabularyStatus: 'pending' | 'error' | 'ready'
}): AcquisitionMenuOption[] {
  return projectCreatureTraitAcquisition({
    host: 'species',
    rulesetId: input.rulesetId,
    traits: input.traits,
    senseVocabulary: input.senseVocabulary,
    senseVocabularyStatus: input.senseVocabularyStatus,
  }).items
}

export function speciesTraitAcquisitionDropdownItems(
  input: Parameters<typeof speciesTraitAcquisitionOptions>[0],
): ButtonDropdownItem[] {
  return toAcquisitionDropdownItems(speciesTraitAcquisitionOptions(input))
}
