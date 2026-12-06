import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { ESLint } from 'eslint'
import { expect } from 'vitest'

import { contractsPackageRoot } from './mechanics-package-export-boundary.lib'

const restrictedImportsRuleIds = [
  'no-restricted-imports',
  '@typescript-eslint/no-restricted-imports',
  'boundaries/dependencies',
] as const

export function isLayerBoundaryViolation(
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

export function createContractsEslintGuardHarness() {
  const eslint = new ESLint({
    cwd: contractsPackageRoot,
    overrideConfigFile: path.join(contractsPackageRoot, 'eslint.config.js'),
  })

  async function expectLayerBoundaryViolation(source: string, filePath: string) {
    const [result] = await eslint.lintText(`${source}\n`, { filePath })
    expect(isLayerBoundaryViolation(result?.messages)).toBe(true)
  }

  async function expectLayerBoundaryAllowed(source: string, filePath: string) {
    const [result] = await eslint.lintText(`${source}\n`, { filePath })
    expect(isLayerBoundaryViolation(result?.messages)).toBe(false)
  }

  return { eslint, expectLayerBoundaryViolation, expectLayerBoundaryAllowed }
}

export function contractsProductionFilePath(relativePath: string): string {
  return path.join(contractsPackageRoot, relativePath)
}

export const contractsGuardHarnessDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)))
