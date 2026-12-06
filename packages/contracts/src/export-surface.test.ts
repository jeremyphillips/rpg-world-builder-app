import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

import {
  BLOCKED_DEEP_CONTENT_PATHS,
  BLOCKED_DEEP_RUNTIME_PATHS,
  EXPORT_SURFACE_MECHANICAL_BARREL_SYMBOLS,
  PUBLIC_CONTENT_ALIASES,
  PUBLIC_RUNTIME_ALIASES,
} from './test/mechanics-boundary-inventory'
import snapshot from './export-surface.snapshot.json'
import * as contentExports from './rpg/content/index'
import * as rootExports from './index'
import * as runtimeExports from './rpg/runtime/index'

function exportNames(moduleExports: Record<string, unknown>): string[] {
  return Object.keys(moduleExports)
    .filter((name) => name !== 'default')
    .sort()
}

describe('@rpg/contracts export surface', () => {
  it('matches the committed root and content barrel snapshots', () => {
    expect(exportNames(rootExports)).toEqual([...snapshot.root])
    expect(exportNames(contentExports)).toEqual([...snapshot.content])
  })

  it('does not re-export removed character builder resolution slice symbols', () => {
    const removedSymbols = [
      'buildCharacterPreview',
      'toCharacterDerivationInput',
      'isChoiceSetSatisfied',
      'isChoiceSetBuilderComplete',
      'areRequiredChoiceSetsSatisfied',
      'areRequiredChoiceSetsBuilderComplete',
      'resolveChoiceSetRequiredToComplete',
    ] as const

    const exported = new Set([...snapshot.root, ...snapshot.content])
    for (const symbol of removedSymbols) {
      expect(exported.has(symbol), `${symbol} should not be on the export surface`).toBe(false)
    }
  })

  it('does not re-export removed prose save consolidation symbols', () => {
    const removedSymbols = [
      'savingThrowFieldGroup',
      'savingThrowEffect',
      'proseSaveConfigurationFields',
      'savingThrowFieldSchema',
      'ProseSavingThrow',
      'RULES_OR_SAVING_THROW_MESSAGE',
      'formatProseSavingThrowClauses',
      'resolveProseSavingThrowDcFromMethod',
    ] as const

    const exported = new Set([...snapshot.root, ...snapshot.content])
    for (const symbol of removedSymbols) {
      expect(exported.has(symbol), `${symbol} should not be on the export surface`).toBe(false)
    }
  })

  it('keeps mechanical construction private across package aliases', () => {
    for (const barrel of [rootExports, contentExports, runtimeExports]) {
      for (const symbol of EXPORT_SURFACE_MECHANICAL_BARREL_SYMBOLS) {
        expect(barrel).not.toHaveProperty(symbol)
      }
    }

    const resolve = createRequire(import.meta.url).resolve
    for (const prefix of PUBLIC_CONTENT_ALIASES) {
      for (const blockedPath of BLOCKED_DEEP_CONTENT_PATHS) {
        expect(() => resolve(`${prefix}/${blockedPath}`)).toThrow(
          expect.objectContaining({ code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' }),
        )
      }
    }
  })

  it('exposes the same facing producers across public runtime aliases', async () => {
    const alias = await import('@rpg/contracts/runtime')
    const rpgAlias = await import('@rpg/contracts/rpg/runtime')
    const symbols = [
      'resolveActionStatBlockRulesFacing',
      'resolveMonsterActionIdentity',
      'resolveTraitFacing',
      'resolveGrantRulesProse',
    ] as const
    for (const symbol of symbols) {
      for (const barrel of [rootExports, alias, rpgAlias]) {
        expect(barrel[symbol]).toBe(runtimeExports[symbol])
      }
      expect(contentExports).not.toHaveProperty(symbol)
    }
  })

  it('rejects deep imports of runtime presentation implementations', () => {
    const resolve = createRequire(import.meta.url).resolve
    for (const prefix of PUBLIC_RUNTIME_ALIASES) {
      for (const blockedPath of BLOCKED_DEEP_RUNTIME_PATHS) {
        expect(() => resolve(`${prefix}/${blockedPath}`)).toThrow(
          expect.objectContaining({ code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' }),
        )
      }
    }
  })

  it('keeps high-risk reorganized symbols on both barrels', () => {
    const symbols = [
      'organizationSchema',
      'grantGroupSchema',
      'resolveLocationConnectionEligibility',
      'buildEquipmentCompactSummary',
      'DEFAULT_CONTENT_CAMPAIGN_ACCESS',
      'getCrossContentRelationshipProjection',
    ] as const

    for (const symbol of symbols) {
      expect(symbol in rootExports, `${symbol} missing from root`).toBe(true)
      expect(symbol in contentExports, `${symbol} missing from content`).toBe(true)
    }
  })
})
