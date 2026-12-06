/**
 * D-005 recurrence prevention for the grant form subgraph (madge@8).
 * Complements grant-form-graph-boundary.guard.test.ts — regex guards enforce import
 * direction at source; this harness fails when scoped import cycles cross ownership layers.
 */
import { describe, expect, it } from 'vitest'

import {
  collectScopedCircularDependencies,
  cycleTouchesFragments,
  normalizeCyclePath,
} from '@/test/form-subgraph-madge.harness'

const GRANT_SUBGRAPH_SCOPE = [
  'src/features/content/lib/forms/grants',
  'src/features/content/lib/form-options',
  'src/features/content/lib/forms/registry',
] as const

const GRANT_SUBGRAPH_SEEDS = [
  'src/features/content/lib/forms/grants/grant-form-schema.ts',
  'src/features/content/lib/forms/registry/content-form-registry.ts',
  'src/features/content/lib/form-options/content-field-option.lib.ts',
] as const

/** Bench-004 D-CYCLE-GRANTS confirmed cycles (bench-004-import-cycle-graph.json). */
const BENCH_GRANT_REGISTRY_CYCLE_FRAGMENTS = [
  ['content-field-option.lib.ts', 'grant-row-presentation'],
  ['content-form-registry.ts', 'grant-row-presentation'],
  ['grant-form-schema.ts', 'proficiency/proficiency-grant-form-fields'],
  ['grant-form-schema.ts', 'equipment/equipment-grant-form-fields'],
  [
    'proficiency/proficiency-grant-form-fields',
    'proficiency/tool-proficiency-pool-form-validation',
    'grant-form-schema.ts',
  ],
] as const

function isGrantModule(path: string): boolean {
  return path.includes('/forms/grants/')
}

function isRegistryOrFormOptionsModule(path: string): boolean {
  return path.includes('/form-options/') || path.includes('/forms/registry/')
}

function formatCycle(cycle: string[]): string {
  return cycle.map(normalizeCyclePath).join(' -> ')
}

describe('grant form graph madge arch', () => {
  it('keeps grant modules out of registry and form-options import cycles', async () => {
    const cycles = await collectScopedCircularDependencies({
      seeds: [...GRANT_SUBGRAPH_SEEDS],
      scopeDirectoryPrefixes: [...GRANT_SUBGRAPH_SCOPE],
    })

    const crossLayerCycles = cycles.filter(
      (cycle) =>
        cycle.some((file) => isGrantModule(normalizeCyclePath(file))) &&
        cycle.some((file) => isRegistryOrFormOptionsModule(normalizeCyclePath(file))),
    )

    expect(
      crossLayerCycles.map(formatCycle),
      'grant modules must not share import cycles with registry/form-options',
    ).toEqual([])
  })

  it('does not reintroduce bench-004 grant-registry presentation cycles', async () => {
    const cycles = await collectScopedCircularDependencies({
      seeds: [...GRANT_SUBGRAPH_SEEDS],
      scopeDirectoryPrefixes: [...GRANT_SUBGRAPH_SCOPE],
    })

    const violations: string[] = []

    for (const cycle of cycles) {
      for (const fragments of BENCH_GRANT_REGISTRY_CYCLE_FRAGMENTS) {
        if (cycleTouchesFragments(cycle, ...fragments)) {
          violations.push(`${fragments.join(' + ')}: ${formatCycle(cycle)}`)
        }
      }
    }

    expect(violations).toEqual([])
  })
})
