import { describe, expect, it } from 'vitest'

import {
  CONTRACTS_CONTENT_MECHANICS_SEEDS,
  CONTRACTS_RUNTIME_MECHANICS_SEEDS,
  MECHANICS_MADGE_GRAPH_TEST_TIMEOUT_MS,
  collectTransitiveDependenciesFromSeeds,
} from './test/mechanics-import-graph.harness'
import { contractsPackageRoot } from './test/mechanics-package-export-boundary.lib'

describe('resolved mechanics consumer import graph', () => {
  it(
    'collects transitive contracts mechanics dependencies from content and runtime seeds',
    async () => {
      const reachable = await collectTransitiveDependenciesFromSeeds(contractsPackageRoot, [
        ...CONTRACTS_CONTENT_MECHANICS_SEEDS,
        ...CONTRACTS_RUNTIME_MECHANICS_SEEDS,
      ])
      expect(reachable.size).toBeGreaterThan(2)
    },
    MECHANICS_MADGE_GRAPH_TEST_TIMEOUT_MS,
  )
})
