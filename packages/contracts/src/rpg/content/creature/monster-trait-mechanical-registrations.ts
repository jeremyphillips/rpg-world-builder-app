import { z } from 'zod'

import { createMechanicalDefinition } from '../preset-family/define-family'
import {
  CREATURE_TRAIT_VOCABULARY_IDS,
  getCreatureTraitVocabularyEntry,
} from '../../vocab/creature/trait-vocabulary'
import { CREATURE_TRAIT_TEMPLATE_IDS } from './traits/templates'
import { MONSTER_TRAIT_FAMILY_DEFINITION_IDS } from './monster-trait-preset-family-registrations'

const TEMPLATE_IDS = new Set<string>(CREATURE_TRAIT_TEMPLATE_IDS)

const emptyMechanicalSchemas = {
  publishSchema: z.object({}).strict(),
  draftSchema: z.object({}).strict(),
}

export function registerMonsterTraitMechanicalDefinitions(): void {
  for (const definitionId of CREATURE_TRAIT_VOCABULARY_IDS) {
    if (TEMPLATE_IDS.has(definitionId)) continue
    if (MONSTER_TRAIT_FAMILY_DEFINITION_IDS.has(definitionId)) continue
    const vocabulary = getCreatureTraitVocabularyEntry(definitionId)
    const label = vocabulary?.label ?? definitionId
    createMechanicalDefinition({
      namespace: 'creature-trait',
      id: definitionId,
      label,
      schemas: emptyMechanicalSchemas,
      acquisitionTarget: { definition: 'monster-trait', definitionId },
      hosts: ['monster'],
    })
  }
}

registerMonsterTraitMechanicalDefinitions()
