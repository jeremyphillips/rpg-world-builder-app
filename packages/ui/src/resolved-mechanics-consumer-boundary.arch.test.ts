import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import {
  assertResolvedContractsAliasParity,
  auditProductionContractsImports,
} from '@rpg/contracts/test/mechanics-boundary'

const uiRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

describe('resolved mechanics consumer boundary (ui)', () => {
  it('keeps ui production modules on public @rpg/contracts entrypoints', () => {
    expect(auditProductionContractsImports(uiRoot, 'src')).toEqual([])
  })

  it('relays public contracts aliases identically from the ui package root', () => {
    expect(assertResolvedContractsAliasParity('ui')).toEqual([])
  })
})
