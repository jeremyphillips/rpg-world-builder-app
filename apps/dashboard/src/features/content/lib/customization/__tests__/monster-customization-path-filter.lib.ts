import { MONSTER_FORM_TAB } from '../../../monsters/lib/form/monster-form-view'

/** Top-level overlay keys mirrored from monster form view prefix routing (body fields only). */
const MONSTER_BODY_OVERLAY_ROOTS = new Set([
  'name',
  'description',
  'size',
  'creatureType',
  'alignment',
  'media',
  'abilityScores',
  'savingThrows',
  'armorClass',
  'hitPoints',
  'movement',
  'movementAlternative',
  'hover',
  'challengeRating',
  'experiencePointsOverride',
  'lair',
  'proficiencies',
  'senses',
  'communication',
  'defenses',
  'forms',
  'equipment',
  'traits',
  'actions',
  'bonusActions',
  'reactions',
  'legendaryActions',
])

const MONSTER_VIEW_EXPLICIT_PATHS = [
  'legendaryActions.uses',
  'legendaryActions.uses.normal',
  'legendaryActions.uses.inLair',
  'proficiencies.savingThrows',
  'proficiencies.savingThrows.strength',
] as const

const MONSTER_HEADER_PATHS = new Set(['name', 'media'])

export function isMonsterCustomizationCoveragePath(path: string): boolean {
  if (MONSTER_HEADER_PATHS.has(path)) return true
  if ((MONSTER_VIEW_EXPLICIT_PATHS as readonly string[]).includes(path)) return true
  if (path.startsWith('proficiencies.savingThrows')) return true

  const root = path.split('.')[0] ?? ''
  if (root.startsWith('_')) return false
  return MONSTER_BODY_OVERLAY_ROOTS.has(root)
}

export const MONSTER_CUSTOMIZATION_IDENTITY_TAB = MONSTER_FORM_TAB.identity
