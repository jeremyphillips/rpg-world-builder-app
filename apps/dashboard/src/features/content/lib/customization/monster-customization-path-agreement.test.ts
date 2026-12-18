import { collectTabPathPrefixes } from '@rpg/ui/form'
import { describe, expect, it } from 'vitest'

import { makeContentFormCtx } from '../fixtures/content-form-ctx'
import { augmentTabsWithHoistedName } from '../forms/shells/layout/content-schema-form-tabs.lib'
import { buildMonsterTabs } from '../../monsters/lib/form/monster-form-fields'
import { monsterFormDef } from '../../monsters/lib/form/monster-form-def'
import {
  MONSTER_FORM_TAB,
  resolveMonsterFormViewForPath,
} from '../../monsters/lib/form/monster-form-view'
import { resolveCustomizationOwningSectionId } from './resolve-customization-sections'

const MONSTER_CUSTOMIZATION_PATH_OWNERS = monsterFormDef.customization?.pathOwners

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

function isMonsterBodyOverlayPath(path: string): boolean {
  if (MONSTER_CUSTOMIZATION_PATH_OWNERS && path in MONSTER_CUSTOMIZATION_PATH_OWNERS) return true
  if ((MONSTER_VIEW_EXPLICIT_PATHS as readonly string[]).includes(path)) return true
  if (path.startsWith('proficiencies.savingThrows')) return true

  const root = path.split('.')[0] ?? ''
  if (root.startsWith('_')) return false
  return MONSTER_BODY_OVERLAY_ROOTS.has(root)
}

function collectMonsterOverlayPaths(tabs: ReturnType<typeof augmentTabsWithHoistedName>): string[] {
  const paths = new Set<string>()

  for (const tab of tabs) {
    for (const prefix of collectTabPathPrefixes(tab)) {
      if (!isMonsterBodyOverlayPath(prefix)) continue
      paths.add(prefix)
      paths.add(`${prefix}.nestedChild`)
    }
  }

  for (const path of Object.keys(MONSTER_CUSTOMIZATION_PATH_OWNERS ?? {})) {
    paths.add(path)
  }

  for (const path of MONSTER_VIEW_EXPLICIT_PATHS) {
    paths.add(path)
  }

  return [...paths]
}

describe('monster customization path agreement', () => {
  it('wires explicit header pathOwners on monsterFormDef', () => {
    expect(MONSTER_CUSTOMIZATION_PATH_OWNERS).toEqual({
      name: MONSTER_FORM_TAB.identity,
      media: MONSTER_FORM_TAB.identity,
    })
  })

  it('matches resolveMonsterFormViewForPath for every monster-owned overlay path', () => {
    const ctx = makeContentFormCtx({
      equipmentCatalogStatus: 'ready',
      equipmentCatalogById: new Map(),
      skillCatalogStatus: 'ready',
    })
    const rawTabs = buildMonsterTabs(ctx)
    const nameField = monsterFormDef.nameField(ctx)
    const tabs = augmentTabsWithHoistedName(rawTabs, nameField)
    const ownedPaths = collectMonsterOverlayPaths(tabs)

    const mismatches: string[] = []
    for (const path of ownedPaths) {
      const customizationSection = resolveCustomizationOwningSectionId(
        path,
        tabs,
        monsterFormDef.customization?.pathOwners,
      )
      const monsterView = resolveMonsterFormViewForPath(path)

      if (customizationSection == null) {
        mismatches.push(`${path}: customization=unowned monster=${monsterView}`)
        continue
      }

      if (customizationSection !== monsterView) {
        mismatches.push(`${path}: customization=${customizationSection} monster=${monsterView}`)
      }
    }

    expect(mismatches, mismatches.join('\n')).toEqual([])
  })
})
