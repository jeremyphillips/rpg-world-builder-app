import { GRAPPLE_DAMAGE_RELATIONSHIP_IDS } from '../../../../vocab/grapple-damage-relationship'
import { DEFAULT_FIXED_SAVE_DC } from '../../../lib/saving-throw/schema'

export const RUNNING_LEAP_DEFAULT_RUNNING_START_FEET = 10 as const
export const RUNNING_LEAP_DEFAULT_LONG_JUMP_FEET = 25 as const
export const TUNNELER_DEFAULT_TUNNEL_DIAMETER_FEET = 10 as const
export const UNDEAD_FORTITUDE_DEFAULT_DC_BONUS = 5 as const
export const FREEZE_DEFAULT_SPEED_REDUCTION_FEET = 20 as const
export const AURA_OF_AUTHORITY_DEFAULT_EMANATION_FEET = 10 as const
export const FEAR_AURA_DEFAULT_EMANATION_FEET = 20 as const
export const FEAR_AURA_DEFAULT_DC = 21 as const
export const BERSERK_DEFAULT_TRIGGER_DIE_FACES = 6 as const
export const BERSERK_DEFAULT_TRIGGER_ON = 6 as const
export const BERSERK_DEFAULT_CREATOR_DISTANCE_FEET = 60 as const
export const BERSERK_DEFAULT_PERSUASION_DC = 15 as const
export const ETHEREAL_SIGHT_DEFAULT_SIGHT_RANGE_FEET = 60 as const
export const HOLD_BREATH_DEFAULT_COUNT = 1 as const
export const HOLD_BREATH_DEFAULT_UNIT = 'hour' as const
export const ILLUMINATION_DEFAULT_RADIUS = 10 as const
export const STANDING_LEAP_DEFAULT_LONG_JUMP = 10 as const
export const REGENERATION_DEFAULT_HIT_POINTS = 10 as const

/** Acquisition defaults for configurable creature trait presets (form seeding and sparse load hydration). */
export function defaultCreatureTraitPresetConfig(
  preset: string,
): Record<string, unknown> | undefined {
  switch (preset) {
    case 'hold-breath':
      return { count: HOLD_BREATH_DEFAULT_COUNT, unit: HOLD_BREATH_DEFAULT_UNIT }
    case 'illumination':
      return { radius: ILLUMINATION_DEFAULT_RADIUS }
    case 'standing-leap':
      return { longJump: STANDING_LEAP_DEFAULT_LONG_JUMP }
    case 'regeneration':
      return {
        hitPoints: REGENERATION_DEFAULT_HIT_POINTS,
        regeneratesAtZeroHp: false,
        interruptedByDamageTypes: [],
      }
    case 'bloodied-fury':
      return { attackScope: 'any' }
    case 'elemental-form':
      return { passageWidth: { value: 1, unit: 'in' }, occupiedSpace: 'any' }
    case 'flexible-form':
      return { passageWidth: { value: 1, unit: 'in' } }
    case 'grapple-damage':
      return { relationships: [...GRAPPLE_DAMAGE_RELATIONSHIP_IDS] }
    case 'berserk':
      return {
        canBeCalmed: false,
        triggerDieFaces: BERSERK_DEFAULT_TRIGGER_DIE_FACES,
        triggerOn: BERSERK_DEFAULT_TRIGGER_ON,
        creatorDistanceFeet: BERSERK_DEFAULT_CREATOR_DISTANCE_FEET,
        persuasionDc: BERSERK_DEFAULT_PERSUASION_DC,
      }
    case 'stench':
      return {
        method: {
          kind: 'saving-throw',
          ability: 'con',
          dcSource: { kind: 'fixed', dc: DEFAULT_FIXED_SAVE_DC },
        },
        successImmunity: false,
      }
    case 'ethereal-sight':
      return { sightRangeFeet: ETHEREAL_SIGHT_DEFAULT_SIGHT_RANGE_FEET }
    case 'running-leap':
      return {
        runningStartFeet: RUNNING_LEAP_DEFAULT_RUNNING_START_FEET,
        longJumpFeet: RUNNING_LEAP_DEFAULT_LONG_JUMP_FEET,
      }
    case 'tunneler':
      return { tunnelDiameterFeet: TUNNELER_DEFAULT_TUNNEL_DIAMETER_FEET }
    case 'incorporeal-movement':
      return { objectEndDamage: { dice: { count: 1, faces: 10 } } }
    case 'undead-fortitude':
      return { dcBonus: UNDEAD_FORTITUDE_DEFAULT_DC_BONUS }
    case 'freeze':
      return { speedReductionFeet: FREEZE_DEFAULT_SPEED_REDUCTION_FEET }
    case 'aura-of-authority':
      return { emanationFeet: AURA_OF_AUTHORITY_DEFAULT_EMANATION_FEET }
    case 'fear-aura':
      return {
        emanationFeet: FEAR_AURA_DEFAULT_EMANATION_FEET,
        method: {
          kind: 'saving-throw',
          ability: 'wis',
          dcSource: { kind: 'fixed', dc: FEAR_AURA_DEFAULT_DC },
        },
      }
    case 'death-burst':
      return {
        resolution: {
          selectionMode: 'self',
          areaOfEffect: {
            shape: 'emanation',
            radius: { value: 10, unit: 'ft' },
          },
          method: {
            kind: 'saving-throw',
            ability: 'dex',
            dcSource: { kind: 'fixed', dc: DEFAULT_FIXED_SAVE_DC },
          },
          effects: [],
          outcomes: [
            { result: 'failed-save', effects: [] },
            { result: 'successful-save', effects: [] },
          ],
        },
      }
    case 'damage-absorption':
      return { negateTriggeringDamage: false }
    default:
      return undefined
  }
}

/** Preset default keys that may be absent after intentional publish-time removal. */
const OPTIONAL_PRESET_HYDRATION_KEYS: Readonly<Record<string, readonly string[]>> = {
  'death-burst': ['resolution'],
}

/** True when a stored row omitted every acquisition default field (catalog strip), not a partial edit. */
export function creatureTraitPresetRowNeedsDefaultHydration(
  row: Record<string, unknown>,
  preset: string,
): boolean {
  const defaults = defaultCreatureTraitPresetConfig(preset)
  if (!defaults || Object.keys(defaults).length === 0) return false
  const optionalKeys = new Set(OPTIONAL_PRESET_HYDRATION_KEYS[preset] ?? [])
  const hydrationKeys = Object.keys(defaults).filter((key) => !optionalKeys.has(key))
  if (hydrationKeys.length === 0) return false
  return !hydrationKeys.some((key) => Object.hasOwn(row, key))
}
