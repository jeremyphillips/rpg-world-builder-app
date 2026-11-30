import { CONSTRICT_RESOLUTION } from './action-presets'
import { buildDamageBreathResolution } from './save-breath-initialization'
import { getActionVocabularyEntry } from '../../vocab/action/action-vocabulary'
import {
  createMechanicalDefinition,
  type DefineFamilyPresetInput,
  type PresetFamilyHandle,
} from '../preset-family/define-family'
import type { z } from 'zod'
import {
  naturalWeaponPresetDraftSchema,
  naturalWeaponPresetPublishSchema,
  savePresetDraftSchema,
  savePresetPublishSchema,
} from './action-preset-family-schemas'
import {
  NATURAL_ATTACK_DAMAGE_TYPE,
  type NaturalAttackVocabularyPresetId,
} from './natural-attack-preset-damage-types'

const BREATH_WEAPON_RECHARGE = { kind: 'recharge', minRoll: 5 } as const
const BREATH_WEAPON_DC_SOURCE = { kind: 'ability', ability: 'con', proficient: true } as const

const DEFAULT_NATURAL_DAMAGE = { dice: { count: 1, faces: 6 } } as const

export const naturalWeaponMechanicalDefinition = createMechanicalDefinition({
  namespace: 'monster-action',
  id: 'natural-weapon',
  label: 'Natural Attack',
  hosts: ['monster'],
  schemas: {
    publishSchema: naturalWeaponPresetPublishSchema,
    draftSchema: naturalWeaponPresetDraftSchema,
  },
  acquisitionTarget: { definition: 'monster-action', kind: 'natural-weapon' },
})

export const saveMechanicalDefinition = createMechanicalDefinition({
  namespace: 'monster-action',
  id: 'save',
  label: 'Saving throw',
  hosts: ['monster'],
  schemas: {
    publishSchema: savePresetPublishSchema,
    draftSchema: savePresetDraftSchema,
  },
  acquisitionTarget: { definition: 'monster-action', kind: 'save' },
})

const NATURAL_ATTACK_PRESET_IDS = Object.keys(NATURAL_ATTACK_DAMAGE_TYPE) as [
  NaturalAttackVocabularyPresetId,
  ...NaturalAttackVocabularyPresetId[],
]

type NaturalAttackPresetId = NaturalAttackVocabularyPresetId
type NaturalWeaponPresetPublishInput = z.input<typeof naturalWeaponPresetPublishSchema>

function buildNaturalAttackFamilyPresets(): [
  DefineFamilyPresetInput<NaturalAttackPresetId, NaturalWeaponPresetPublishInput>,
  ...DefineFamilyPresetInput<NaturalAttackPresetId, NaturalWeaponPresetPublishInput>[],
] {
  const rows = NATURAL_ATTACK_PRESET_IDS.map((presetId) => {
    const entry = getActionVocabularyEntry(presetId)
    if (!entry?.naturalForm) {
      throw new Error(`Expected natural form for vocabulary preset ${presetId}`)
    }
    return {
      id: presetId,
      label: entry.label,
      initialConfig: {
        form: entry.naturalForm,
        mode: 'melee' as const,
        reach: 5,
        damage: DEFAULT_NATURAL_DAMAGE,
        damageType: NATURAL_ATTACK_DAMAGE_TYPE[presetId],
      },
    } satisfies DefineFamilyPresetInput<NaturalAttackPresetId, NaturalWeaponPresetPublishInput>
  })
  const [first, ...rest] = rows
  if (!first) throw new Error('Natural Attack family requires at least one preset.')
  return [first, ...rest]
}

export const naturalAttackFamily: PresetFamilyHandle<NaturalAttackPresetId> =
  naturalWeaponMechanicalDefinition.defineFamily({
    id: 'natural-attack',
    label: 'Natural Attack',
    generic: {
      description: 'Configure form, reach, and damage for a natural weapon.',
      initialConfig: {
        mode: 'melee',
        reach: 5,
        damage: DEFAULT_NATURAL_DAMAGE,
        damageType: 'bludgeoning',
      },
    },
    presets: buildNaturalAttackFamilyPresets(),
  })

export const breathWeaponFamily = saveMechanicalDefinition.defineFamily({
  id: 'breath-weapon',
  label: 'Breath Weapon',
  generic: {
    description: 'Configure the area, saving throw, and effects.',
    initialConfig: {},
  },
  presets: [
    {
      id: 'fire-breath',
      label: 'Fire Breath',
      initialConfig: {
        dcSource: BREATH_WEAPON_DC_SOURCE,
        resolution: buildDamageBreathResolution('fire'),
        limitedUse: BREATH_WEAPON_RECHARGE,
      },
    },
    {
      id: 'lightning-breath',
      label: 'Lightning Breath',
      initialConfig: {
        dcSource: BREATH_WEAPON_DC_SOURCE,
        resolution: buildDamageBreathResolution('lightning'),
        limitedUse: BREATH_WEAPON_RECHARGE,
      },
    },
  ],
})

export const constrictRecognizedPreset = saveMechanicalDefinition.defineRecognizedPreset({
  id: 'constrict',
  label: 'Constrict',
  initialConfig: {
    dcSource: { kind: 'ability', ability: 'str', proficient: true },
    resolution: CONSTRICT_RESOLUTION,
  },
})
