import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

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
    const blocked = [
      'createMechanicalDefinition',
      'getRegisteredPresetFamilyHandle',
      'isFixedAreaSaveFamily',
      'parsePublishConfigForRegistration',
      'registerMechanicalDefinition',
      'resolveActionDisplayName',
      'resolveActionNameAuthority',
      'registerSaveMechanicalDescriptor',
      'envelopeSaveTargetingBinding',
      'deriveEnvelopeSaveAuthoringBinding',
      'envelopeSaveAuthoringPaths',
      'qualifyEnvelopeSaveAuthoringRowPath',
      'SaveTargetingBinding',
    ]
    for (const barrel of [rootExports, contentExports, runtimeExports]) {
      for (const symbol of blocked) expect(barrel).not.toHaveProperty(symbol)
    }

    const resolve = createRequire(import.meta.url).resolve
    for (const prefix of ['@rpg/contracts/content', '@rpg/contracts/rpg/content']) {
      expect(() =>
        resolve(`${prefix}/lib/resolution/envelope-save/normalize-save-resolution`),
      ).toThrow(expect.objectContaining({ code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' }))
      expect(() =>
        resolve(`${prefix}/lib/resolution/envelope-save/resolve-envelope-save-capability`),
      ).toThrow(expect.objectContaining({ code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' }))
      expect(() =>
        resolve(`${prefix}/lib/resolution/envelope-save/save-mechanical-descriptor`),
      ).toThrow(expect.objectContaining({ code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' }))
      expect(() => resolve(`${prefix}/naming/resolve-action-display-name`)).toThrow(
        expect.objectContaining({ code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' }),
      )
      expect(() => resolve(`${prefix}/preset-family/define-family`)).toThrow(
        expect.objectContaining({ code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' }),
      )
      expect(() =>
        resolve(`${prefix}/lib/resolution/envelope-save/save-targeting-binding`),
      ).toThrow(expect.objectContaining({ code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' }))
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
    const paths = [
      'monster/presentation/resolve-action-stat-block-rules-facing',
      'monster/action/resolve-monster-action-identity',
      'monster/action/resolve-action-display-name',
      'facing/resolve-trait-facing',
      'creature/grants/resolve-grant-rules-prose',
    ] as const
    for (const prefix of ['@rpg/contracts/runtime', '@rpg/contracts/rpg/runtime']) {
      for (const path of paths) {
        expect(() => resolve(`${prefix}/${path}`)).toThrow(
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
