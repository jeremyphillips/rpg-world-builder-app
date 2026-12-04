import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

const dashboardRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const ruleId = '@typescript-eslint/no-restricted-imports'
const masterDetailBodyPath = path.join(
  dashboardRoot,
  'src/features/content/components/master-detail/editor/internal/detail-body.tsx',
)
const primaryHostPath = path.join(
  dashboardRoot,
  'src/features/content/primary-fields-host/structured-primary-fields-host-panel.tsx',
)

function hasRestrictedImport(messages: ESLint.LintResult['messages'] | undefined) {
  return messages?.some((message) => message.ruleId === ruleId && message.severity === 2) ?? false
}

describe('master–detail domain ESLint import guards', () => {
  it('blocks direct monster feature imports from master–detail production modules', async () => {
    const eslint = new ESLint({
      cwd: dashboardRoot,
      overrideConfigFile: path.join(dashboardRoot, 'eslint.config.js'),
    })

    const [result] = await eslint.lintText(
      "import { MonsterSpellPickerHost } from '../../../../monsters/components/form/spells/spell-picker-host'\n",
      { filePath: masterDetailBodyPath },
    )

    expect(hasRestrictedImport(result?.messages)).toBe(true)
  })

  it('allows primary-fields-host imports from master–detail production modules', async () => {
    const eslint = new ESLint({
      cwd: dashboardRoot,
      overrideConfigFile: path.join(dashboardRoot, 'eslint.config.js'),
    })

    const [result] = await eslint.lintText(
      "import { StructuredPrimaryFieldsHostPanel } from '../../../../primary-fields-host/structured-primary-fields-host-panel'\n",
      { filePath: masterDetailBodyPath },
    )

    expect(hasRestrictedImport(result?.messages)).toBe(false)
  })

  it('blocks spell-picker-host imports outside the primary-fields host panel', async () => {
    const eslint = new ESLint({
      cwd: dashboardRoot,
      overrideConfigFile: path.join(dashboardRoot, 'eslint.config.js'),
    })

    const [result] = await eslint.lintText(
      "import { MonsterSpellPickerHost } from '../monsters/components/form/spells/spell-picker-host'\n",
      {
        filePath: path.join(dashboardRoot, 'src/features/content/classes/components/fixture.ts'),
      },
    )

    expect(hasRestrictedImport(result?.messages)).toBe(true)
  })

  it('permits spell-picker-host import on the primary-fields host panel', async () => {
    const eslint = new ESLint({
      cwd: dashboardRoot,
      overrideConfigFile: path.join(dashboardRoot, 'eslint.config.js'),
    })

    const [result] = await eslint.lintText(
      "import { MonsterSpellPickerHost } from '../monsters/components/form/spells/spell-picker-host'\n",
      { filePath: primaryHostPath },
    )

    expect(hasRestrictedImport(result?.messages)).toBe(false)
  })
})
