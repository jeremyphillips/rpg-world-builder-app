import { describe, it } from 'vitest'

import {
  contractsProductionFilePath,
  createContractsEslintGuardHarness,
} from './test/contracts-eslint-guard-harness'

describe('resolved layer import boundary (contracts)', () => {
  const { expectLayerBoundaryViolation, expectLayerBoundaryAllowed } =
    createContractsEslintGuardHarness()

  const contentModule = contractsProductionFilePath('src/rpg/content/lib/example-boundary.ts')
  const runtimeModule = contractsProductionFilePath(
    'src/rpg/runtime/creature/grants/example-boundary.ts',
  )

  it('rejects content-layer value imports of runtime internals', async () => {
    await expectLayerBoundaryViolation(
      "import { resolveTraitFacing } from '@rpg/contracts/runtime'",
      contentModule,
    )
  })

  it('rejects relayed content imports of runtime grant prose owners', async () => {
    await expectLayerBoundaryViolation(
      "import { resolveGrantRulesProse } from '@rpg/contracts/runtime'",
      contentModule,
    )
  })

  it('allows runtime-layer imports of public content grant shapes', async () => {
    await expectLayerBoundaryAllowed(
      "import type { GrantGroups } from '../../../content/lib/grants'",
      runtimeModule,
    )
  })

  it('rejects campaign imports of runtime character builder assembly internals', async () => {
    const campaignModule = contractsProductionFilePath('src/rpg/campaign/example-boundary.ts')
    await expectLayerBoundaryViolation(
      "import { collectSourcedGrants } from '@rpg/contracts/runtime'",
      campaignModule,
    )
  })
})
