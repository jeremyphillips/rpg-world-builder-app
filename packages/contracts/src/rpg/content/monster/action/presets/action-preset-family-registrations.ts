import { CONSTRICT_RESOLUTION } from './action-presets'
import {
  BREATH_PRESET_IDS,
  buildBreathPresetResolution,
  buildGenericFixedAreaSaveDraftShell,
  type BreathPresetId,
} from './save-breath-initialization'
import { getActionVocabularyEntry } from '../../../../vocab/action/action-vocabulary'
import {
  createMechanicalDefinition,
  type DefineFamilyPresetInput,
  type PresetFamilyHandle,
} from '../../../preset-family/define-family'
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
import { getAbilityCompactLabel, type Ability } from '../../../../vocab/ability'

type SavePresetPublishInput = z.input<typeof savePresetPublishSchema>

function breathAcquisitionSavePhrase(ability: Ability, tail: string): string {
  return `${getAbilityCompactLabel(ability)} save ${tail}`
}

const BREATH_WEAPON_RECHARGE = { kind: 'recharge', minRoll: 5 } as const
export const BREATH_WEAPON_DC_SOURCE = {
  kind: 'ability',
  reference: { kind: 'ability', ability: 'con' },
  proficient: true,
} as const

const SLEEP_BREATH_ASSIGNMENT_DESCRIPTION =
  'Taking damage ends the effect on a target. As an action, an ally within 5 feet of a target can wake the target.'

const BREATH_WEAPON_PRESET_META: Record<
  BreathPresetId,
  {
    label: string
    description: string
    searchTerms: readonly string[]
    assignmentDescription?: string
  }
> = {
  'fire-breath': {
    label: 'Fire Breath',
    description: `Exhale fire in a cone; ${breathAcquisitionSavePhrase('dex', 'for damage.')}`,
    searchTerms: ['fire breath', 'breath', 'cone', 'exhale', 'dragon', 'fire'],
  },
  'lightning-breath': {
    label: 'Lightning Breath',
    description: `Exhale lightning along a line; ${breathAcquisitionSavePhrase('dex', 'for damage.')}`,
    searchTerms: ['lightning breath', 'breath', 'line', 'exhale', 'dragon', 'lightning'],
  },
  'acid-breath': {
    label: 'Acid Breath',
    description: `Exhale acid along a line; ${breathAcquisitionSavePhrase('dex', 'for damage.')}`,
    searchTerms: ['acid breath', 'breath', 'line', 'exhale', 'dragon', 'acid', 'black dragon'],
  },
  'cold-breath': {
    label: 'Cold Breath',
    description: `Exhale cold in a cone; ${breathAcquisitionSavePhrase('con', 'for damage.')}`,
    searchTerms: [
      'cold breath',
      'frost breath',
      'frost',
      'breath',
      'cone',
      'exhale',
      'dragon',
      'cold',
    ],
  },
  'poison-breath': {
    label: 'Poison Breath',
    description: `Exhale poison in a cone; ${breathAcquisitionSavePhrase('con', 'for damage.')}`,
    searchTerms: ['poison breath', 'breath', 'cone', 'exhale', 'dragon', 'poison', 'green dragon'],
  },
  'steam-breath': {
    label: 'Steam Breath',
    description: `Exhale scalding steam in a cone; ${breathAcquisitionSavePhrase('con', 'for damage.')}`,
    searchTerms: ['steam breath', 'breath', 'cone', 'exhale', 'mephit', 'steam'],
  },
  'blinding-breath': {
    label: 'Blinding Breath',
    description: `Exhale blinding glare in a cone; ${breathAcquisitionSavePhrase('dex', 'or be blinded.')}`,
    searchTerms: ['blinding breath', 'breath', 'cone', 'exhale', 'blinded', 'dust mephit'],
  },
  'petrifying-breath': {
    label: 'Petrifying Breath',
    description: `Exhale petrifying gas in a cone; ${breathAcquisitionSavePhrase('con', 'with repeat saves.')}`,
    searchTerms: ['petrifying breath', 'breath', 'cone', 'exhale', 'petrified', 'gorgon', 'medusa'],
  },
  'sleep-breath': {
    label: 'Sleep Breath',
    description: `Exhale soporific gas in a cone; ${breathAcquisitionSavePhrase('con', 'with repeat saves.')}`,
    searchTerms: ['sleep breath', 'breath', 'cone', 'exhale', 'unconscious', 'dragon'],
    assignmentDescription: SLEEP_BREATH_ASSIGNMENT_DESCRIPTION,
  },
  'paralyzing-breath': {
    label: 'Paralyzing Breath',
    description: `Exhale paralytic gas in a cone; ${breathAcquisitionSavePhrase('con', 'with repeat saves.')}`,
    searchTerms: ['paralyzing breath', 'breath', 'cone', 'exhale', 'paralyzed', 'ghoul'],
  },
  'repulsion-breath': {
    label: 'Repulsion Breath',
    description: `Exhale repulsion energy in a cone; ${breathAcquisitionSavePhrase('str', 'or pushed and prone.')}`,
    searchTerms: ['repulsion breath', 'breath', 'cone', 'exhale', 'prone', 'bronze dragon', 'push'],
  },
  'slowing-breath': {
    label: 'Slowing Breath',
    description: `Exhale slowing gas in a cone; ${breathAcquisitionSavePhrase('con', 'or slowed reactions and speed.')}`,
    searchTerms: ['slowing breath', 'breath', 'cone', 'exhale', 'copper dragon', 'slow'],
  },
  'weakening-breath': {
    label: 'Weakening Breath',
    description: `Exhale weakening gas in a cone; ${breathAcquisitionSavePhrase('str', `or ${getAbilityCompactLabel('str')} debuff.`)}`,
    searchTerms: ['weakening breath', 'breath', 'cone', 'exhale', 'gold dragon', 'weak'],
  },
}

function buildBreathWeaponFamilyPresets() {
  return BREATH_PRESET_IDS.map((presetId) => {
    const meta = BREATH_WEAPON_PRESET_META[presetId]
    return {
      id: presetId,
      label: meta.label,
      description: meta.description,
      searchTerms: meta.searchTerms,
      initialConfig: {
        resolution: buildBreathPresetResolution(presetId, { dcSource: BREATH_WEAPON_DC_SOURCE }),
        limitedUse: BREATH_WEAPON_RECHARGE,
        ...(meta.assignmentDescription ? { description: meta.assignmentDescription } : {}),
      } satisfies SavePresetPublishInput,
    }
  })
}

const DEFAULT_NATURAL_DAMAGE = { dice: { count: 1, faces: 6 } } as const

const NATURAL_ATTACK_PRESET_DESCRIPTIONS: Record<NaturalAttackVocabularyPresetId, string> = {
  bite: 'Bite a target for piercing damage.',
  claw: 'Strike with claws for slashing damage.',
  slam: 'Slam a target for bludgeoning damage.',
  gore: 'Gore a target for piercing damage.',
  ram: 'Ram a target for bludgeoning damage.',
  sting: 'Sting a target for piercing damage.',
  tail: 'Strike with the tail for bludgeoning damage.',
  talons: 'Rake with talons for slashing damage.',
  tentacle: 'Lash a target for bludgeoning damage.',
  rend: 'Tear a target for slashing damage.',
}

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
      description: NATURAL_ATTACK_PRESET_DESCRIPTIONS[presetId],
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
      description: 'Configure reach and damage.',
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
    description: 'Configure area, saving throws, and effects.',
    initialConfig: { resolution: buildGenericFixedAreaSaveDraftShell() },
    searchTerms: ['breath', 'cone', 'line', 'exhale'],
  },
  // Preset rows are validated by savePresetPublishSchema before registration.
  presets: buildBreathWeaponFamilyPresets() as never,
})

export const constrictRecognizedPreset = saveMechanicalDefinition.defineRecognizedPreset({
  id: 'constrict',
  label: 'Constrict',
  description: 'Squeeze a creature and deal damage.',
  initialConfig: {
    resolution: CONSTRICT_RESOLUTION,
  },
})
