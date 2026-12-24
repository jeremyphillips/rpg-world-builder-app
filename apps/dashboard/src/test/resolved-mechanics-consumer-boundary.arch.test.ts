/**
 * §706 consumer-owned mechanics boundary suite — runs under Turbo affected when dashboard changes.
 */
import path from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  MECHANICS_MADGE_GRAPH_TEST_TIMEOUT_MS,
  assertResolvedContractsAliasParity,
  auditProductionContractsImports,
  collectConsumerMechanicsGraphViolations,
  collectTypeScriptResolvedImportViolations,
} from '@rpg/contracts/test/mechanics-boundary'

import { dashboardRoot } from './eslint-guard-harness'

const DASHBOARD_MECHANICS_SEEDS = [
  'src/features/content/lib/forms/grants/persisted-grant-fields.ts',
  'src/features/content/lib/forms/mechanics/save-authoring/compose-envelope-save-authoring-fields.tsx',
  'src/features/content/lib/forms/grants/grant-form-schema.ts',
] as const

describe('resolved mechanics consumer boundary (dashboard)', () => {
  it('keeps dashboard production modules on public @rpg/contracts entrypoints', () => {
    expect(auditProductionContractsImports(dashboardRoot, 'src')).toEqual([])
  })

  it(
    'keeps dashboard mechanics subgraph entrypoints free of private transitive owners',
    async () => {
      const violations = await collectConsumerMechanicsGraphViolations(dashboardRoot, [
        ...DASHBOARD_MECHANICS_SEEDS,
      ])
      expect(violations).toEqual([])
    },
    MECHANICS_MADGE_GRAPH_TEST_TIMEOUT_MS,
  )

  it('resolves dashboard @/ and @rpg/contracts imports through the TypeScript program', () => {
    const violations = collectTypeScriptResolvedImportViolations('dashboard', [
      ...DASHBOARD_MECHANICS_SEEDS,
    ])
    expect(violations).toEqual([])
  }, 120_000)

  it('relays public contracts aliases identically from the dashboard package root', () => {
    expect(assertResolvedContractsAliasParity('dashboard')).toEqual([])
  })

  it('binds dashboard mechanics seeds to dashboard package paths', () => {
    for (const seed of DASHBOARD_MECHANICS_SEEDS) {
      expect(path.join(dashboardRoot, seed)).toMatch(/apps\/dashboard\//)
    }
  })
})
