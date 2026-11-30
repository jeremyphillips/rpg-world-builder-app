import { ACTION_PRESET_ENTRIES, CONSTRICT_RESOLUTION, type ActionPresetId } from './action-presets'
import { buildDamageBreathResolution } from './save-breath-initialization'
import { getActionVocabularyEntry } from '../../vocab/action/action-vocabulary'
import {
  createMechanicalDefinition,
  type DefineFamilyPresetInput,
  type PresetFamilyHandle,
} from '../preset-family/define-family'
import {
  naturalWeaponPresetDraftSchema,
  naturalWeaponPresetPublishSchema,
  savePresetDraftSchema,
  savePresetPublishSchema,
} from './action-preset-family-schemas'

const BREATH_WEAPON_RECHARGE = { kind: 'recharge', minRoll: 5 } as const
const BREATH_WEAPON_DC_SOURCE = { kind: 'ability', ability: 'con', proficient: true } as const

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

const NATURAL_ATTACK_PRESET_IDS = [
  'bite',
  'claw',
  'slam',
  'gore',
  'ram',
  'sting',
  'tail',
  'talons',
  'tentacle',
  'rend',
] as const satisfies readonly ActionPresetId[]

type NaturalAttackPresetId = (typeof NATURAL_ATTACK_PRESET_IDS)[number]

function buildNaturalAttackFamilyPresets(): [
  DefineFamilyPresetInput<NaturalAttackPresetId>,
  ...DefineFamilyPresetInput<NaturalAttackPresetId>[],
] {
  const rows = NATURAL_ATTACK_PRESET_IDS.map((presetId) => {
    const preset = ACTION_PRESET_ENTRIES[presetId]
    if (preset.mechanics !== 'attack-roll') {
      throw new Error(`Expected attack-roll preset for ${presetId}`)
    }
    const label = getActionVocabularyEntry(preset.vocabularyId)?.label ?? presetId
    return {
      id: presetId,
      label,
      initialConfig: {
        form: preset.defaults.naturalForm,
        mode: preset.defaults.mode,
        reach: preset.defaults.reach,
        damage: preset.defaults.damage,
        damageType: preset.defaults.damageType,
      },
    } satisfies DefineFamilyPresetInput<NaturalAttackPresetId>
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
        damage: { dice: { count: 1, faces: 6 } },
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

/** Legacy acquisition preset id to stored identity fields. */
export function actionPresetIdentityFromLegacyPresetId(presetId: ActionPresetId): {
  familyId?: string
  recognizedPresetId?: string
} {
  if (presetId === 'multiattack') return {}
  if (presetId === 'breath-weapon') {
    return { familyId: 'breath-weapon', recognizedPresetId: 'fire-breath' }
  }
  if (presetId === 'constrict') return { recognizedPresetId: 'constrict' }
  const preset = ACTION_PRESET_ENTRIES[presetId]
  if (preset?.mechanics === 'attack-roll') {
    return { familyId: 'natural-attack', recognizedPresetId: presetId }
  }
  return {}
}
