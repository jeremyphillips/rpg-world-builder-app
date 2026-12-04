import type { z } from 'zod'

import {
  CREATURE_TRAIT_VOCABULARY_IDS,
  getCreatureTraitVocabularyEntry,
  type CreatureTraitVocabularyId,
} from '../../../vocab/creature/trait-vocabulary'
import { createMechanicalDefinition } from '../../preset-family/define-family'
import { CREATURE_TRAIT_TEMPLATE_IDS } from '../traits/templates'
import {
  auraOfAuthorityDraftSchema,
  auraOfAuthoritySchema,
  difficultTerrainAuraDraftSchema,
  difficultTerrainAuraSchema,
  fearAuraDraftSchema,
  fearAuraSchema,
  freezeDraftSchema,
  freezeSchema,
  incorporealMovementDraftSchema,
  incorporealMovementSchema,
  runningLeapConfigurableDraftSchema,
  runningLeapConfigurableSchema,
  tunnelerConfigurableDraftSchema,
  tunnelerConfigurableSchema,
  undeadFortitudeDraftSchema,
  undeadFortitudeSchema,
} from '../trait-presets/trait-preset-config-schemas'

/** Vocabulary ids registered as preset families — not flat mechanical shells. */
const MONSTER_TRAIT_PRESET_FAMILY_VOCABULARY_IDS = [
  'amphibiousness',
  'damage-absorption',
  'damage-aura',
  'flexible-form',
  'elemental-form',
  'death-burst',
  'grapple-damage',
] as const satisfies readonly CreatureTraitVocabularyId[]

const TEMPLATE_IDS = new Set<string>(CREATURE_TRAIT_TEMPLATE_IDS)
const PRESET_FAMILY_IDS = new Set<string>(MONSTER_TRAIT_PRESET_FAMILY_VOCABULARY_IDS)

const SCHEMA_BACKED_FLAT_MONSTER_TRAITS = [
  {
    definitionId: 'difficult-terrain-aura',
    publishSchema: difficultTerrainAuraSchema,
    draftSchema: difficultTerrainAuraDraftSchema,
  },
  {
    definitionId: 'running-leap',
    publishSchema: runningLeapConfigurableSchema,
    draftSchema: runningLeapConfigurableDraftSchema,
  },
  {
    definitionId: 'tunneler',
    publishSchema: tunnelerConfigurableSchema,
    draftSchema: tunnelerConfigurableDraftSchema,
  },
  {
    definitionId: 'incorporeal-movement',
    publishSchema: incorporealMovementSchema,
    draftSchema: incorporealMovementDraftSchema,
  },
  {
    definitionId: 'undead-fortitude',
    publishSchema: undeadFortitudeSchema,
    draftSchema: undeadFortitudeDraftSchema,
  },
  {
    definitionId: 'freeze',
    publishSchema: freezeSchema,
    draftSchema: freezeDraftSchema,
  },
  {
    definitionId: 'aura-of-authority',
    publishSchema: auraOfAuthoritySchema,
    draftSchema: auraOfAuthorityDraftSchema,
  },
  {
    definitionId: 'fear-aura',
    publishSchema: fearAuraSchema,
    draftSchema: fearAuraDraftSchema,
  },
] as const satisfies ReadonlyArray<{
  definitionId: CreatureTraitVocabularyId
  publishSchema: z.ZodType
  draftSchema: z.ZodType
}>

const SCHEMA_BACKED_FLAT_MONSTER_TRAIT_IDS = new Set<string>(
  SCHEMA_BACKED_FLAT_MONSTER_TRAITS.map((row) => row.definitionId),
)

/**
 * Fixed and other flat vocabulary traits (no preset family). Kept explicit so registration
 * does not scan the full vocabulary at module load.
 */
const FIXED_FLAT_MONSTER_TRAIT_VOCABULARY_IDS = [
  'ice-walk',
  'agile',
  'earth-glide',
  'flyby',
  'spider-climb',
  'web-walker',
  'siege-monster',
  'immutable-form',
  'abduct',
  'divine-awareness',
  'inscrutable',
  'demonic-restoration',
  'diabolical-restoration',
  'exalted-restoration',
  'fiendish-restoration',
  'wishes',
  'blood-frenzy',
  'bloodied-frenzy',
  'beast-of-burden',
  'jumper',
  'ephemeral',
  'invisibility',
  'blurred-form',
  'reactive',
  'evasion',
  'speak-with-beasts-and-plants',
  'bloodied-fury',
  'ethereal-sight',
  'mimicry',
  'berserk',
  'elemental-restoration',
  'stench',
  'hold-breath',
  'illumination',
  'water-breathing',
  'standing-leap',
  'regeneration',
  'swarm',
] as const satisfies readonly CreatureTraitVocabularyId[]

function assertFlatMonsterTraitRegistrationCoverage(): void {
  const registered = new Set<string>([
    ...SCHEMA_BACKED_FLAT_MONSTER_TRAITS.map((row) => row.definitionId),
    ...FIXED_FLAT_MONSTER_TRAIT_VOCABULARY_IDS,
  ])
  for (const definitionId of CREATURE_TRAIT_VOCABULARY_IDS) {
    if (TEMPLATE_IDS.has(definitionId)) continue
    if (PRESET_FAMILY_IDS.has(definitionId)) continue
    if (!registered.has(definitionId)) {
      throw new Error(`Flat monster trait registration is missing vocabulary id "${definitionId}".`)
    }
  }
}

function registerFlatMonsterTraitShell(definitionId: CreatureTraitVocabularyId): void {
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

function registerSchemaBackedFlatMonsterTrait(
  input: (typeof SCHEMA_BACKED_FLAT_MONSTER_TRAITS)[number],
): void {
  const vocabulary = getCreatureTraitVocabularyEntry(input.definitionId)
  const label = vocabulary?.label ?? input.definitionId
  createMechanicalDefinition({
    namespace: 'creature-trait',
    id: input.definitionId,
    label,
    schemas: {
      publishSchema: input.publishSchema,
      draftSchema: input.draftSchema,
    },
    acquisitionTarget: { definition: 'monster-trait', definitionId: input.definitionId },
    hosts: ['monster'],
  })
}

export function registerFlatMonsterTraitMechanicals(): void {
  assertFlatMonsterTraitRegistrationCoverage()
  for (const row of SCHEMA_BACKED_FLAT_MONSTER_TRAITS) {
    registerSchemaBackedFlatMonsterTrait(row)
  }
  for (const definitionId of FIXED_FLAT_MONSTER_TRAIT_VOCABULARY_IDS) {
    if (SCHEMA_BACKED_FLAT_MONSTER_TRAIT_IDS.has(definitionId)) continue
    registerFlatMonsterTraitShell(definitionId)
  }
}
