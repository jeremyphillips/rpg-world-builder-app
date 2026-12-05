import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { ESLint } from 'eslint'

export const dashboardRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

export const restrictedImportsRuleId = '@typescript-eslint/no-restricted-imports'

export function isRestrictedImportViolation(
  messages: ESLint.LintResult['messages'] | undefined,
): boolean {
  return (
    messages?.some(
      (message) => message.ruleId === restrictedImportsRuleId && message.severity === 2,
    ) ?? false
  )
}

export function createDashboardEslintGuardHarness() {
  const eslint = new ESLint({
    cwd: dashboardRoot,
    overrideConfigFile: path.join(dashboardRoot, 'eslint.config.js'),
  })

  async function expectRestrictedImport(
    source: string,
    filePath: string,
    expectRestricted: boolean,
  ) {
    const [result] = await eslint.lintText(`${source}\n`, { filePath })
    expect(isRestrictedImportViolation(result?.messages)).toBe(expectRestricted)
  }

  return { eslint, expectRestrictedImport }
}
