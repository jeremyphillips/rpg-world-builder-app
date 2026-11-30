import { createMechanicalDefinition } from '../preset-family/define-family'
import {
  CREATURE_TRAIT_VOCABULARY_IDS,
  getCreatureTraitVocabularyEntry,
} from '../../vocab/creature/trait-vocabulary'
import { CREATURE_TRAIT_TEMPLATE_IDS } from './traits/templates'
import { listPresetFamilies } from '../preset-family/mechanical-definition-registry'

const TEMPLATE_IDS = new Set<string>(CREATURE_TRAIT_TEMPLATE_IDS)

export function registerMonsterTraitMechanicalDefinitions(): void {
  for (const definitionId of CREATURE_TRAIT_VOCABULARY_IDS) {
    if (TEMPLATE_IDS.has(definitionId)) continue
    if (listPresetFamilies('creature-trait', definitionId).length > 0) continue
    const vocabulary = getCreatureTraitVocabularyEntry(definitionId)
    const label = vocabulary?.label ?? definitionId
    createMechanicalDefinition({
      namespace: 'creature-trait',
      id: definitionId,
      label,
      acquisitionTarget: { definition: 'monster-trait', definitionId },
      hosts: ['monster'],
    })
  }
}

registerMonsterTraitMechanicalDefinitions()
