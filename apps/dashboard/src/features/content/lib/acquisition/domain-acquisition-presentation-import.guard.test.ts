import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

const dashboardRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..')

describe('domain acquisition presentation import guard', () => {
  it('blocks ButtonDropdownItem imports from class acquisition lib', async () => {
    const eslint = new ESLint({
      cwd: dashboardRoot,
      overrideConfigFile: path.join(dashboardRoot, 'eslint.config.js'),
    })

    const [result] = await eslint.lintText("import type { ButtonDropdownItem } from '@rpg/ui'\n", {
      filePath: path.join(
        dashboardRoot,
        'src/features/content/classes/lib/class-feature-acquisition.ts',
      ),
    })

    expect(
      result?.messages.some(
        (message) => message.ruleId === 'no-restricted-imports' && message.severity === 2,
      ),
    ).toBe(true)
  })

  it('blocks ButtonDropdownGroup imports from species acquisition lib', async () => {
    const eslint = new ESLint({
      cwd: dashboardRoot,
      overrideConfigFile: path.join(dashboardRoot, 'eslint.config.js'),
    })

    const [result] = await eslint.lintText("import type { ButtonDropdownGroup } from '@rpg/ui'\n", {
      filePath: path.join(
        dashboardRoot,
        'src/features/content/species/lib/species-trait-acquisition.ts',
      ),
    })

    expect(
      result?.messages.some(
        (message) => message.ruleId === 'no-restricted-imports' && message.severity === 2,
      ),
    ).toBe(true)
  })

  it('blocks MasterDetailAcquisition imports from the master-detail barrel', async () => {
    const eslint = new ESLint({
      cwd: dashboardRoot,
      overrideConfigFile: path.join(dashboardRoot, 'eslint.config.js'),
    })

    const [result] = await eslint.lintText(
      "import type { MasterDetailAcquisition } from '@/features/content/components/master-detail'\n",
      {
        filePath: path.join(
          dashboardRoot,
          'src/features/content/species/lib/species-trait-acquisition.ts',
        ),
      },
    )

    expect(
      result?.messages.some(
        (message) => message.ruleId === 'no-restricted-imports' && message.severity === 2,
      ),
    ).toBe(true)
  })

  it('blocks removed master-detail-acquisition-config.types from monster acquisition lib', async () => {
    const eslint = new ESLint({
      cwd: dashboardRoot,
      overrideConfigFile: path.join(dashboardRoot, 'eslint.config.js'),
    })

    const [result] = await eslint.lintText(
      "import type { MasterDetailAcquisitionConfig } from './master-detail-acquisition-config.types'\n",
      {
        filePath: path.join(
          dashboardRoot,
          'src/features/content/monsters/lib/traits/monster-trait-acquisition.ts',
        ),
      },
    )

    expect(
      result?.messages.some(
        (message) => message.ruleId === 'no-restricted-imports' && message.severity === 2,
      ),
    ).toBe(true)
  })

  it('allows toAcquisitionDropdownItems at the master-detail acquisition adapter', async () => {
    const eslint = new ESLint({
      cwd: dashboardRoot,
      overrideConfigFile: path.join(dashboardRoot, 'eslint.config.js'),
    })

    const [result] = await eslint.lintText(
      "import { toAcquisitionDropdownItems } from '@/features/content/lib/acquisition'\n",
      {
        filePath: path.join(
          dashboardRoot,
          'src/features/content/components/master-detail/list/adapt-master-detail-acquisition.ts',
        ),
      },
    )

    expect(
      result?.messages.some(
        (message) => message.ruleId === 'no-restricted-imports' && message.severity === 2,
      ),
    ).toBe(false)
  })
})
