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

const apiRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

const API_MECHANICS_SEEDS = [
  'src/features/vocabulary/ruleset-patch/mechanics-patch.service.ts',
] as const

describe('resolved mechanics consumer boundary (api)', () => {
  it('keeps api production modules on public @rpg/contracts entrypoints', () => {
    expect(auditProductionContractsImports(apiRoot, 'src')).toEqual([])
  })

  it(
    'keeps api mechanics entrypoints free of private transitive owners',
    async () => {
      const violations = await collectConsumerMechanicsGraphViolations(apiRoot, [
        ...API_MECHANICS_SEEDS,
      ])
      expect(violations).toEqual([])
    },
    MECHANICS_MADGE_GRAPH_TEST_TIMEOUT_MS,
  )

  it('resolves api mechanics imports through the TypeScript program', () => {
    expect(collectTypeScriptResolvedImportViolations('api', [...API_MECHANICS_SEEDS])).toEqual([])
  })

  it('relays public contracts aliases identically from the api package root', () => {
    expect(assertResolvedContractsAliasParity('api')).toEqual([])
  })
})
