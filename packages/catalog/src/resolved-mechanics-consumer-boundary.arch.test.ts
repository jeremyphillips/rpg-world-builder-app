import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import {
  MECHANICS_MADGE_GRAPH_TEST_TIMEOUT_MS,
  assertResolvedContractsAliasParity,
  auditProductionContractsImports,
  collectConsumerMechanicsGraphViolations,
  collectTypeScriptResolvedImportViolations,
} from '@rpg/contracts/test/mechanics-boundary'

const catalogRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const CATALOG_MECHANICS_SEEDS = [
  'src/grants/grant-coverage-inventory.ts',
  'src/species/index.ts',
] as const

describe('resolved mechanics consumer boundary (catalog)', () => {
  it('keeps catalog production modules on public @rpg/contracts entrypoints', () => {
    expect(auditProductionContractsImports(catalogRoot, 'src')).toEqual([])
  })

  it(
    'keeps catalog grant inventory entrypoints free of private transitive owners',
    async () => {
      const violations = await collectConsumerMechanicsGraphViolations(catalogRoot, [
        ...CATALOG_MECHANICS_SEEDS,
      ])
      expect(violations).toEqual([])
    },
    MECHANICS_MADGE_GRAPH_TEST_TIMEOUT_MS,
  )

  it('resolves catalog mechanics imports through the TypeScript program', () => {
    expect(
      collectTypeScriptResolvedImportViolations('catalog', [...CATALOG_MECHANICS_SEEDS]),
    ).toEqual([])
  })

  it('relays public contracts aliases identically from the catalog package root', () => {
    expect(assertResolvedContractsAliasParity('catalog')).toEqual([])
  })
})
