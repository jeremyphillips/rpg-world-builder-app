import { describe, expect, it } from 'vitest'

import { consumerContractsImportOffenders } from './test/mechanics-consumer-import-audit.lib'

describe('resolved mechanics consumer import boundary', () => {
  it('rejects deep @rpg/contracts package imports in consumer-shaped sources', () => {
    const offenders = consumerContractsImportOffenders(
      `import { registerMechanicalDefinition } from '@rpg/contracts/rpg/content/preset-family/define-family'\n`,
      'fixture.ts',
    )
    expect(offenders.length).toBeGreaterThan(0)
  })

  it('allows public @rpg/contracts barrel imports in consumer-shaped sources', () => {
    expect(
      consumerContractsImportOffenders(
        `import { grantGroupSchema } from '@rpg/contracts/content'\n`,
        'fixture.ts',
      ),
    ).toEqual([])
  })
})
