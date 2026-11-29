import { z } from 'zod'

import { overlayAtomic } from '../lib/system-overlay/annotate'
import { overlaySlugList } from '../lib/system-overlay/overlay-presets'
import { addCustomRefinementIssue } from '../../../lib/add-custom-refinement-issue'

import { diceSchema, dieFaceSchema } from '../../primitives/dice'
import {
  averageRollValue,
  formatRollValue,
  rollSchema,
  type RollValue,
} from '../../primitives/mechanics/roll'
import { ROLL_FLAT_OPERATORS } from '../../primitives/mechanics/roll-form-flat'
import { PHYSICAL_DAMAGE_TYPE_IDS } from '../../vocab/damage/physical'
import {
  getWeaponPropertyLabel,
  weaponCategorySchema,
  weaponMasterySchema,
  weaponModeSchema,
  weaponPropertySchema,
  type WeaponProperty,
} from '../../vocab/weapon'
import type { EquipmentBaseFields } from './base'
import { equipmentVariantValidationMessages } from './equipment-variant-messages'

// ---------------------------------------------------------------------------
// Damage types — weapons deal only physical damage.
// ---------------------------------------------------------------------------

export const weaponDamageTypeSchema = z.enum(PHYSICAL_DAMAGE_TYPE_IDS)

export type WeaponDamageType = z.infer<typeof weaponDamageTypeSchema>

// ---------------------------------------------------------------------------
// Range — normal reach in feet; long is optional (absent for melee-only)
// ---------------------------------------------------------------------------

export const weaponRangeSchema = z
  .object({
    normal: z.number().int().positive(),
    long: z.number().int().positive().optional(),
  })
  .superRefine((range, ctx) => {
    if (range.long !== undefined && range.long <= range.normal) {
      addCustomRefinementIssue(ctx, equipmentVariantValidationMessages.longRangeExceedsNormal(), [
        'long',
      ])
    }
  })

export type WeaponRange = z.infer<typeof weaponRangeSchema>

const EMPTY_STAT_DISPLAY = '—'

/** Formats weapon properties for display (e.g. "Versatile, Finesse" or "—"). */
export function formatWeaponProperties(properties: readonly WeaponProperty[]): string {
  return properties.length > 0
    ? properties.map((p) => getWeaponPropertyLabel(p)).join(', ')
    : EMPTY_STAT_DISPLAY
}

/** Formats a weapon range for display (e.g. "80/320 ft." or "5 ft."). */
export function formatWeaponRange(range: WeaponRange): string {
  return range.long !== undefined ? `${range.normal}/${range.long} ft.` : `${range.normal} ft.`
}

// ---------------------------------------------------------------------------
// Damage — shared RollValue primitive (dice, flat, or both).
// ---------------------------------------------------------------------------

/** Weapon damage uses the shared roll primitive. */
export const weaponDamageSchema = rollSchema

/**
 * Draft weapon damage. Partial dice are kept; empty rolls are not rejected.
 * Publish still uses {@link weaponDamageSchema}.
 */
export const weaponDamageDraftSchema = overlayAtomic(
  z.object({
    dice: overlayAtomic(
      z
        .object({
          count: z.number().int().min(1).optional(),
          faces: dieFaceSchema.optional(),
        })
        .optional(),
      'draft weapon damage dice',
    ),
    flat: z.number().int().optional(),
    flatOperator: z.enum(ROLL_FLAT_OPERATORS).optional(),
    flatAmount: z.coerce.number().int().min(0).optional(),
  }),
  'draft weapon damage roll',
)

export type WeaponDamage = RollValue

/** Formats weapon damage for display (e.g. "1d6", "1", "1d8+2"). */
export function formatWeaponDamage(d: WeaponDamage): string {
  return formatRollValue(d)
}

/**
 * Returns the average damage for a weapon damage value.
 *
 * @example averageWeaponDamage({ dice: { count: 1, faces: 8 } }) // 4.5
 * @example averageWeaponDamage({ flat: 1 })                    // 1
 */
export function averageWeaponDamage(d: WeaponDamage): number {
  return averageRollValue(d)
}

// ---------------------------------------------------------------------------
// Weapon equipment variant
// ---------------------------------------------------------------------------

/** Kind-specific fields for `kind: 'weapon'`. Spread onto {@link EquipmentBaseFields}. */
export const weaponEquipmentKindFields = {
  kind: z.literal('weapon'),
  category: weaponCategorySchema,
  mode: weaponModeSchema,
  /**
   * Optional on stored weapons. Weapon publish authoring requires a roll and
   * damage type. A dedicated flow for non-damaging weapons is deferred.
   */
  damage: weaponDamageSchema.optional(),
  /** Must be present whenever `damage` is present, and absent otherwise. */
  damageType: weaponDamageTypeSchema.optional(),
  /** Dice rolled when wielded two-handed; present only when 'versatile' in properties. */
  versatileDamage: diceSchema.optional(),
  properties: overlaySlugList(weaponPropertySchema),
  mastery: weaponMasterySchema,
  /** Normal/long throw or fire range in feet. Present for thrown/ranged weapons. */
  range: weaponRangeSchema.optional(),
  /** Prose for the 'special' property, such as the lance mounted rule. */
  specialRules: z.string().optional(),
} as const

export const weaponEquipmentKindSchema = z.object(weaponEquipmentKindFields)

export type WeaponEquipmentKindFields = z.infer<typeof weaponEquipmentKindSchema>

/** Cross-field invariants for weapon equipment records. */
export function refineWeaponEquipment(
  val: EquipmentBaseFields & WeaponEquipmentKindFields,
  ctx: z.RefinementCtx,
): void {
  const hasDamage = val.damage !== undefined
  const hasDamageType = val.damageType !== undefined
  if (hasDamage !== hasDamageType) {
    addCustomRefinementIssue(
      ctx,
      equipmentVariantValidationMessages.damageDamageTypeTogether(),
      hasDamage ? ['damageType'] : ['damage'],
    )
  }

  const hasVersatile = val.properties.includes('versatile')
  const hasVersatileDamage = val.versatileDamage !== undefined
  if (hasVersatile && !hasVersatileDamage) {
    addCustomRefinementIssue(ctx, equipmentVariantValidationMessages.versatileDamageRequired(), [
      'versatileDamage',
    ])
  }
  if (!hasVersatile && hasVersatileDamage) {
    addCustomRefinementIssue(ctx, equipmentVariantValidationMessages.versatileDamageForbidden(), [
      'versatileDamage',
    ])
  }
}
