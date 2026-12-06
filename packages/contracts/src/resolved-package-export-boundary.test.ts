import { describe, expect, it } from 'vitest'

import * as contentExports from './rpg/content/index'
import * as rootExports from './index'
import * as runtimeExports from './rpg/runtime/index'
import { auditProductionContractsImports } from './test/mechanics-consumer-import-audit.lib'
import {
  BLOCKED_DEEP_CONTENT_PATHS,
  BLOCKED_DEEP_RUNTIME_PATHS,
  GRANT_COLLECTOR_PREFIXES,
  PUBLIC_CONTENT_ALIASES,
  PUBLIC_ROOT_ALIASES,
  PUBLIC_RUNTIME_ALIASES,
  RETIRED_BARREL_WRITERS,
  RETIRED_GRANT_COLLECTOR_PATHS,
  contractsPackageRoot,
  createContractsConsumerResolver,
  expectDeepPathsNotExported,
  expectDynamicImportNotExported,
} from './test/mechanics-package-export-boundary.lib'

const ROOT_CONTENT_SHARED_SYMBOLS = ['grantGroupSchema', 'listRegisteredDefinitions'] as const

const CONTENT_ONLY_SYMBOLS = [
  'monsterSaveTargetingBinding',
  'deathBurstResolutionTargetingBinding',
] as const

const resolveFromContracts = createContractsConsumerResolver('contracts')
const resolveFromCatalog = createContractsConsumerResolver('catalog')
const resolveFromApi = createContractsConsumerResolver('api')
const resolveFromUi = createContractsConsumerResolver('ui')
const resolveFromDashboard = createContractsConsumerResolver('dashboard')

const consumerResolvers = [
  ['@rpg/catalog', resolveFromCatalog],
  ['@rpg/api', resolveFromApi],
  ['@rpg/ui', resolveFromUi],
  ['@rpg/dashboard', resolveFromDashboard],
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
    expectDeepPathsNotExported(
      resolveFromContracts,
      PUBLIC_CONTENT_ALIASES,
      BLOCKED_DEEP_CONTENT_PATHS,
    )
  })

  it('rejects deep private runtime imports across package export aliases', () => {
    expectDeepPathsNotExported(
      resolveFromContracts,
      PUBLIC_RUNTIME_ALIASES,
      BLOCKED_DEEP_RUNTIME_PATHS,
    )
  })

  it.each(consumerResolvers)(
    'rejects deep private content imports when resolved from %s consumers',
    (_consumer, resolvePackage) => {
      expectDeepPathsNotExported(resolvePackage, PUBLIC_CONTENT_ALIASES, BLOCKED_DEEP_CONTENT_PATHS)
    },
  )

  it.each(consumerResolvers)(
    'rejects deep private runtime imports when resolved from %s consumers',
    (_consumer, resolvePackage) => {
      expectDeepPathsNotExported(resolvePackage, PUBLIC_RUNTIME_ALIASES, BLOCKED_DEEP_RUNTIME_PATHS)
    },
  )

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
      expect(resolveFromContracts(prefix)).toMatch(/packages\/contracts\/src\/index\.ts$/)
    }
  })

  it('does not expose retired grant collectors on public barrels or export paths', () => {
    for (const barrel of [rootExports, contentExports, runtimeExports]) {
      expect(barrel).not.toHaveProperty('collectSourcedGrants')
    }
    expectDeepPathsNotExported(
      resolveFromContracts,
      GRANT_COLLECTOR_PREFIXES,
      RETIRED_GRANT_COLLECTOR_PATHS,
    )
  })

  it.each(consumerResolvers)(
    'rejects retired grant collector deep imports when resolved from %s consumers',
    (_consumer, resolvePackage) => {
      expectDeepPathsNotExported(
        resolvePackage,
        GRANT_COLLECTOR_PREFIXES,
        RETIRED_GRANT_COLLECTOR_PATHS,
      )
    },
  )

  it('rejects dynamic import() of deep private mechanics paths', async () => {
    const dynamicSpecifiers = [
      `${PUBLIC_CONTENT_ALIASES[0]}/${BLOCKED_DEEP_CONTENT_PATHS[0]}`,
      `${PUBLIC_CONTENT_ALIASES[1]}/preset-family/define-family`,
      `${PUBLIC_RUNTIME_ALIASES[0]}/${BLOCKED_DEEP_RUNTIME_PATHS[0]}`,
      `${PUBLIC_RUNTIME_ALIASES[1]}/creature/grants/resolve-grant-rules-prose`,
    ]

    for (const specifier of dynamicSpecifiers) {
      await expectDynamicImportNotExported(specifier)
    }
  })

  it('keeps contracts modules free of packagedeep @rpg/contracts self-bypass imports', () => {
    expect(auditProductionContractsImports(contractsPackageRoot, 'src')).toEqual([])
  })

  it('does not relay retired writers through public namespace imports', async () => {
    const relayTargets = [
      await import('@rpg/contracts'),
      await import('@rpg/contracts/content'),
      await import('@rpg/contracts/runtime'),
    ]

    for (const namespace of relayTargets) {
      for (const symbol of RETIRED_BARREL_WRITERS) {
        expect(namespace).not.toHaveProperty(symbol)
      }
      expect(namespace).not.toHaveProperty('collectSourcedGrants')
    }
  })
})
