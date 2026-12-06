/**
 * §706 resolved import graph — see packages/contracts/docs/mechanics-boundary-reconciliation.md
 */
import { describe, expect, it } from 'vitest'

import { findPrivateMechanicsPathViolations } from './test/mechanics-boundary-inventory'
import { collectContractsMechanicsGraphViolations } from './test/mechanics-import-graph.harness'

describe('resolved mechanics import graph (contracts)', () => {
  it('rejects indirect content-to-runtime ownership edges in the resolved import graph', async () => {
    const violations = await collectContractsMechanicsGraphViolations()
    expect(violations).toEqual([])
  })

  it('flags packaged deep-import markers in consumer relay fixtures', () => {
    expect(
      findPrivateMechanicsPathViolations([
        '@rpg/contracts/rpg/content/preset-family/define-family',
      ]),
    ).not.toEqual([])
  })
})
