import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

import { createDashboardEslintGuardHarness, dashboardRoot } from './eslint-guard-harness'

const { expectRestrictedImport } = createDashboardEslintGuardHarness()
const resolveFromDashboard = createRequire(path.join(dashboardRoot, 'package.json')).resolve

const grantFormModule = path.join('src/features/content/lib/forms/grants/persisted-grant-fields.ts')

const RETIRED_BARREL_SYMBOLS = [
  'registerMechanicalDefinition',
  'registerFixedAreaSaveFamily',
  'registerSaveMechanicalDescriptor',
  'createMechanicalDefinition',
] as const

const BLOCKED_DEEP_IMPORTS = [
  '@rpg/contracts/rpg/content/preset-family/define-family',
  '@rpg/contracts/rpg/content/preset-family/mechanical-definition-registry',
  '@rpg/contracts/rpg/runtime/character-builder/assembly/collect-sourced-grants',
] as const

describe('resolved contracts import boundary (dashboard)', () => {
  it('allows public save targeting bindings through the content subpath', async () => {
    await expectRestrictedImport(
      `import { monsterSaveTargetingBinding, deathBurstResolutionTargetingBinding } from '@rpg/contracts/content'\n`,
      grantFormModule,
      false,
    )
  })

  it('allows public grant schema imports used by persisted grant authoring', async () => {
    await expectRestrictedImport(
      `import { grantGroupsSchema } from '@rpg/contracts/content'\n`,
      grantFormModule,
      false,
    )
  })

  it('does not resolve retired registry writers from public package barrels', async () => {
    const content = await import('@rpg/contracts/content')
    for (const symbol of RETIRED_BARREL_SYMBOLS) {
      expect(content).not.toHaveProperty(symbol)
    }
  })

  it('rejects deep private mechanical construction imports at package resolution time', () => {
    for (const specifier of BLOCKED_DEEP_IMPORTS) {
      expect(() => resolveFromDashboard(specifier)).toThrow(
        expect.objectContaining({ code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' }),
      )
    }
  })

  it('keeps dashboard production modules from importing private mechanical construction paths', () => {
    const source = readFileSync(
      path.join(dashboardRoot, 'src/features/content/lib/forms/grants/persisted-grant-fields.ts'),
      'utf8',
    )
    expect(source).not.toMatch(/preset-family\/define-family/)
    expect(source).not.toMatch(/collect-sourced-grants/)
    expect(source).toMatch(/@rpg\/contracts/)
  })
})
