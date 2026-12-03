import { getSpellDeliveryMethodLabel } from '../../../vocab/spell/delivery-method'
import type { GameTermEntry, VocabularyTerm } from '../../../vocab/types'
import {
  RESOLUTION_ATTACK_TYPE_ENTRIES,
  type ResolutionAttackType,
} from '../../../vocab/resolution'

export {
  RESOLUTION_ATTACK_TYPE_TERM as SPELL_RESOLUTION_ATTACK_TYPE_TERM,
  RESOLUTION_ATTACK_TYPE_ENTRIES as SPELL_RESOLUTION_ATTACK_TYPE_ENTRIES,
  RESOLUTION_ATTACK_TYPES as SPELL_RESOLUTION_ATTACK_TYPES,
  type ResolutionAttackType as SpellResolutionAttackType,
} from '../../../vocab/resolution'

const SPELL_RESOLUTION_ATTACK_TYPE_TO_DELIVERY = {
  'melee-spell': 'melee-spell-attack',
  'ranged-spell': 'ranged-spell-attack',
} as const satisfies Record<ResolutionAttackType, string>

export function getSpellResolutionAttackTypeLabel(attackType: string): string {
  const deliveryId = SPELL_RESOLUTION_ATTACK_TYPE_TO_DELIVERY[attackType as ResolutionAttackType]
  if (deliveryId) return getSpellDeliveryMethodLabel(deliveryId)
  return RESOLUTION_ATTACK_TYPE_ENTRIES[attackType as ResolutionAttackType]?.label ?? attackType
}

export const SPELL_APPLICATION_PATTERN_TERM = {
  label: 'Application Pattern',
  description: 'How repeated applications of a resolution effect are modeled.',
  sentence: {
    singular: 'application pattern',
    plural: 'application patterns',
  },
} as const satisfies VocabularyTerm

export const SPELL_APPLICATION_PATTERN_KIND_ENTRIES = {
  projectiles: {
    label: 'Projectiles',
    description:
      'Each projectile or beam applies the resolution effects separately (e.g. Magic Missile darts).',
  },
} as const satisfies Record<string, GameTermEntry>

export type SpellApplicationPatternKind = keyof typeof SPELL_APPLICATION_PATTERN_KIND_ENTRIES

export const SPELL_APPLICATION_PATTERN_KINDS = Object.keys(
  SPELL_APPLICATION_PATTERN_KIND_ENTRIES,
) as [SpellApplicationPatternKind, ...SpellApplicationPatternKind[]]

export const SPELL_APPLICATION_PATTERN_COUNT_TYPES = ['fixed'] as const

export type SpellApplicationPatternCountType =
  (typeof SPELL_APPLICATION_PATTERN_COUNT_TYPES)[number]

export const SPELL_APPLICATION_PATTERN_APPLICATION_MODES = ['per-projectile'] as const

export type SpellApplicationPatternApplicationMode =
  (typeof SPELL_APPLICATION_PATTERN_APPLICATION_MODES)[number]

export function getSpellApplicationPatternKindLabel(kind: string): string {
  return SPELL_APPLICATION_PATTERN_KIND_ENTRIES[kind as SpellApplicationPatternKind]?.label ?? kind
}
