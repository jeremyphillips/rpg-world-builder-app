/**
 * §706 resolved import graph — see packages/contracts/docs/mechanics-boundary-reconciliation.md
 */
import { describe, expect, it } from 'vitest'

import {
  findPrivateMechanicsPathViolations,
  findTransitiveGraphPrivateViolations,
} from './test/mechanics-boundary-inventory'
import {
  MECHANICS_MADGE_GRAPH_TEST_TIMEOUT_MS,
  collectContractsMechanicsGraphViolations,
} from './test/mechanics-import-graph.harness'

describe('resolved mechanics import graph (contracts)', () => {
  it(
    'rejects indirect content-to-runtime ownership edges in the resolved import graph',
    async () => {
      const violations = await collectContractsMechanicsGraphViolations()
      expect(violations).toEqual([])
    },
    MECHANICS_MADGE_GRAPH_TEST_TIMEOUT_MS,
  )

  it('flags packaged deep-import markers in consumer relay fixtures', () => {
    expect(
      findPrivateMechanicsPathViolations([
        '@rpg/contracts/rpg/content/preset-family/define-family',
      ]),
    ).not.toEqual([])
  })

  it('flags transitive graph private construction markers in planted paths', () => {
    expect(
      findTransitiveGraphPrivateViolations([
        'src/rpg/content/lib/resolution/envelope-save/normalize-save-resolution.ts',
      ]),
    ).toEqual([
      'src/rpg/content/lib/resolution/envelope-save/normalize-save-resolution.ts (lib/resolution/envelope-save/normalize-save-resolution)',
    ])
  })
})
