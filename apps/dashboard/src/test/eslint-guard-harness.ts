import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { ESLint } from 'eslint'

export const dashboardRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

export const restrictedImportsRuleIds = [
  'no-restricted-imports',
  '@typescript-eslint/no-restricted-imports',
] as const

export function isRestrictedImportViolation(
  messages: ESLint.LintResult['messages'] | undefined,
): boolean {
  return (
    messages?.some(
      (message) =>
        message.severity === 2 &&
        message.ruleId !== null &&
        restrictedImportsRuleIds.includes(
          message.ruleId as (typeof restrictedImportsRuleIds)[number],
        ),
    ) ?? false
  )
}

export function isRestrictedSyntaxViolation(
  messages: ESLint.LintResult['messages'] | undefined,
  messageIncludes?: string,
): boolean {
  return (
    messages?.some(
      (message) =>
        message.severity === 2 &&
        message.ruleId === 'no-restricted-syntax' &&
        (messageIncludes === undefined || message.message.includes(messageIncludes)),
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

  async function expectRestrictedSyntax(
    source: string,
    filePath: string,
    expectRestricted: boolean,
    messageIncludes?: string,
  ) {
    const [result] = await eslint.lintText(`${source}\n`, { filePath })
    expect(isRestrictedSyntaxViolation(result?.messages, messageIncludes)).toBe(expectRestricted)
  }

  return { eslint, expectRestrictedImport, expectRestrictedSyntax }
}
