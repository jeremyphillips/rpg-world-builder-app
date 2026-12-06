import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

import * as contentExports from './rpg/content/index'
import * as rootExports from './index'
import * as runtimeExports from './rpg/runtime/index'

const resolve = createRequire(import.meta.url).resolve

const PUBLIC_CONTENT_ALIASES = ['@rpg/contracts/content', '@rpg/contracts/rpg/content'] as const
const PUBLIC_RUNTIME_ALIASES = ['@rpg/contracts/runtime', '@rpg/contracts/rpg/runtime'] as const
const PUBLIC_ROOT_ALIASES = ['@rpg/contracts'] as const

const RETIRED_BARREL_WRITERS = [
  'registerFixedAreaSaveFamily',
  'registerMechanicalDefinition',
  'registerSaveMechanicalDescriptor',
  'registerSaveMechanicalDescriptors',
  'createMechanicalDefinition',
  'getRegisteredPresetFamilyHandle',
  'parsePublishConfigForRegistration',
  'envelopeSaveTargetingBinding',
  'deriveEnvelopeSaveAuthoringBinding',
] as const

const BLOCKED_DEEP_CONTENT_PATHS = [
  'lib/resolution/envelope-save/normalize-save-resolution',
  'lib/resolution/envelope-save/resolve-envelope-save-capability',
  'lib/resolution/envelope-save/save-mechanical-descriptor',
  'lib/resolution/envelope-save/save-targeting-binding',
  'naming/resolve-action-display-name',
  'preset-family/define-family',
  'preset-family/mechanical-definition-registry',
] as const

const BLOCKED_DEEP_RUNTIME_PATHS = [
  'monster/presentation/resolve-action-stat-block-rules-facing',
  'monster/action/resolve-monster-action-identity',
  'monster/action/resolve-action-display-name',
  'facing/resolve-trait-facing',
  'creature/grants/resolve-grant-rules-prose',
  'character-builder/resolvers/grants/collect-sourced-grants',
] as const

const ROOT_CONTENT_SHARED_SYMBOLS = ['grantGroupSchema', 'listRegisteredDefinitions'] as const
const CONTENT_ONLY_SYMBOLS = [
  'monsterSaveTargetingBinding',
  'deathBurstResolutionTargetingBinding',
] as const

describe('resolved package export boundary', () => {
  it('keeps retired mechanical writers off every public contracts barrel', () => {
    for (const barrel of [rootExports, contentExports, runtimeExports]) {
      for (const symbol of RETIRED_BARREL_WRITERS) {
        expect(barrel).not.toHaveProperty(symbol)
      }
    }
  })

  it('rejects deep private content imports across package export aliases', () => {
    for (const prefix of PUBLIC_CONTENT_ALIASES) {
      for (const path of BLOCKED_DEEP_CONTENT_PATHS) {
        expect(() => resolve(`${prefix}/${path}`)).toThrow(
          expect.objectContaining({ code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' }),
        )
      }
    }
  })

  it('rejects deep private runtime imports across package export aliases', () => {
    for (const prefix of PUBLIC_RUNTIME_ALIASES) {
      for (const path of BLOCKED_DEEP_RUNTIME_PATHS) {
        expect(() => resolve(`${prefix}/${path}`)).toThrow(
          expect.objectContaining({ code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' }),
        )
      }
    }
  })

  it('exposes approved public symbols consistently across root and content aliases', async () => {
    const root = await import('@rpg/contracts')
    const content = await import('@rpg/contracts/content')
    const legacyContent = await import('@rpg/contracts/rpg/content')

    for (const symbol of ROOT_CONTENT_SHARED_SYMBOLS) {
      expect(symbol in root, `${symbol} missing from @rpg/contracts`).toBe(true)
      expect(symbol in content, `${symbol} missing from @rpg/contracts/content`).toBe(true)
      expect(symbol in legacyContent, `${symbol} missing from @rpg/contracts/rpg/content`).toBe(
        true,
      )
      expect(root[symbol]).toBe(content[symbol])
      expect(content[symbol]).toBe(legacyContent[symbol])
    }

    for (const symbol of CONTENT_ONLY_SYMBOLS) {
      expect(symbol in content, `${symbol} missing from @rpg/contracts/content`).toBe(true)
      expect(symbol in legacyContent, `${symbol} missing from @rpg/contracts/rpg/content`).toBe(
        true,
      )
      expect(content[symbol]).toBe(legacyContent[symbol])
      expect(root[symbol]).toBe(content[symbol])
    }
  })

  it('relays runtime facing producers through every runtime alias to the same implementation', async () => {
    const runtime = await import('@rpg/contracts/runtime')
    const legacyRuntime = await import('@rpg/contracts/rpg/runtime')
    const symbols = [
      'resolveActionStatBlockRulesFacing',
      'resolveTraitFacing',
      'resolveGrantRulesProse',
    ] as const

    for (const symbol of symbols) {
      expect(runtime[symbol]).toBe(runtimeExports[symbol])
      expect(legacyRuntime[symbol]).toBe(runtimeExports[symbol])
      expect(contentExports).not.toHaveProperty(symbol)
    }
  })

  it('resolves the public root entrypoint for direct barrel imports', () => {
    for (const prefix of PUBLIC_ROOT_ALIASES) {
      expect(resolve(prefix)).toMatch(/packages\/contracts\/src\/index\.ts$/)
    }
  })

  it('does not expose retired grant collectors on public barrels or export paths', () => {
    for (const barrel of [rootExports, contentExports, runtimeExports]) {
      expect(barrel).not.toHaveProperty('collectSourcedGrants')
    }
    for (const path of [
      'character-builder/resolvers/grants/collect-sourced-grants',
      'rpg/runtime/character-builder/assembly/collect-sourced-grants',
    ]) {
      for (const prefix of [...PUBLIC_RUNTIME_ALIASES, ...PUBLIC_ROOT_ALIASES]) {
        expect(() => resolve(`${prefix}/${path}`)).toThrow(
          expect.objectContaining({ code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' }),
        )
      }
    }
  })
})
